import re
from uuid import UUID
from typing import Literal

from sqlalchemy import String, and_, cast, exists, func, or_, select, update
from sqlalchemy.orm import Session

from clinical_ai.core.errors import ConflictError, NotFoundError, ValidationError
from clinical_ai.db.models import (
    Patient,
    PatientAddress,
    PatientEmergencyContact,
    PatientIdentifier,
)
from clinical_ai.schemas.patients import (
    CreatePatientRequest,
    EmergencyContactRequest,
    PatientAddressRequest,
    PatientDetail,
    PatientListItem,
    UpdatePatientRequest,
)
from clinical_ai.services.audit import AuditService


class PatientService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_patients(
        self,
        query_text: str | None,
        limit: int,
        offset: int,
        sort_by: Literal["default", "name", "date_of_birth"] = "default",
        sort_order: Literal["asc", "desc"] = "asc",
    ) -> list[PatientListItem]:
        identifier_subquery = (
            select(PatientIdentifier.identifier_value)
            .where(
                PatientIdentifier.patient_id == Patient.id,
                PatientIdentifier.is_active.is_(True),
            )
            .order_by(PatientIdentifier.created_at.desc())
            .limit(1)
            .correlate(Patient)
            .scalar_subquery()
        )
        query = (
            select(Patient, identifier_subquery.label("active_identifier"))
            .where(Patient.is_active.is_(True))
        )

        if sort_by == "name":
            name_columns = (Patient.first_name, Patient.last_name)
            query = query.order_by(
                *(column.desc() if sort_order == "desc" else column.asc()
                  for column in name_columns)
            )
        elif sort_by == "date_of_birth":
            date_column = Patient.date_of_birth
            query = query.order_by(
                date_column.desc() if sort_order == "desc" else date_column.asc()
            )
        else:
            query = query.order_by(Patient.last_name, Patient.first_name)

        query = query.limit(limit).offset(offset)

        if query_text:
            terms = query_text.strip().split()
            if terms:
                full_name = func.concat_ws(
                    " ",
                    Patient.first_name,
                    Patient.last_name,
                )
                searchable_dates = [
                    func.to_char(Patient.date_of_birth, "DD.MM.YYYY"),
                    func.to_char(Patient.date_of_birth, "FMDD.FMMM.YYYY"),
                    func.to_char(Patient.date_of_birth, "DD/MM/YYYY"),
                    func.to_char(Patient.date_of_birth, "FMDD/FMMM/YYYY"),
                    func.to_char(Patient.date_of_birth, "MM/DD/YYYY"),
                    func.to_char(Patient.date_of_birth, "FMMM/FMDD/YYYY"),
                    func.to_char(Patient.date_of_birth, "DD-MM-YYYY"),
                    func.to_char(Patient.date_of_birth, "FMDD-FMMM-YYYY"),
                    cast(Patient.date_of_birth, String),
                ]
                query = query.where(
                    and_(
                        *(
                            or_(
                                full_name.ilike(f"%{term}%"),
                                func.unaccent(full_name).ilike(
                                    func.unaccent(f"%{term}%")
                                ),
                                or_(
                                    *(date_value.ilike(f"%{term}%")
                                      for date_value in searchable_dates)
                                ),
                                Patient.phone_e164.ilike(f"%{term}%"),
                                Patient.email.ilike(f"%{term}%"),
                                cast(Patient.id, String).ilike(f"%{term}%"),
                                exists(
                                    select(PatientIdentifier.id).where(
                                        PatientIdentifier.patient_id == Patient.id,
                                        PatientIdentifier.is_active.is_(True),
                                        PatientIdentifier.identifier_value.ilike(
                                            f"%{term}%"
                                        ),
                                    )
                                )
                            )
                            for term in terms
                        )
                    )
                )

        return [
            PatientListItem(
                id=patient.id,
                first_name=patient.first_name,
                last_name=patient.last_name,
                date_of_birth=patient.date_of_birth,
                gender=patient.gender,
                phone_e164=patient.phone_e164,
                email=patient.email,
                active_identifier=active_identifier,
                is_active=patient.is_active,
            )
            for patient, active_identifier in self.db.execute(query).unique().all()
        ]

    def get_patient(self, patient_id: UUID) -> PatientDetail:
        patient = self._get_patient(patient_id)
        identifiers = self.db.scalars(
            select(PatientIdentifier)
            .where(PatientIdentifier.patient_id == patient.id)
            .order_by(PatientIdentifier.created_at.desc())
        ).all()
        address = self.db.scalar(
            select(PatientAddress).where(PatientAddress.patient_id == patient.id)
        )
        contacts = self.db.scalars(
            select(PatientEmergencyContact)
            .where(
                PatientEmergencyContact.patient_id == patient.id,
                PatientEmergencyContact.is_active.is_(True),
            )
            .order_by(PatientEmergencyContact.last_name)
        ).all()
        return PatientDetail(
            **patient.__dict__,
            identifiers=identifiers,
            address=address,
            emergency_contacts=contacts,
        )

    def create_patient(
        self,
        request: CreatePatientRequest,
        actor_id: UUID,
    ) -> PatientDetail:
        self._validate_insurance(
            request.insurance_status,
            request.insurance_name,
            request.insurance_code,
        )
        rodne_number = self._normalize_rodne_number(request.rodne_number)

        patient = Patient(
            first_name=request.first_name.strip(),
            last_name=request.last_name.strip(),
            date_of_birth=request.date_of_birth,
            gender=request.gender,
            citizenship_country_code=(
                request.citizenship_country_code.upper()
                if request.citizenship_country_code
                else None
            ),
            phone_e164=request.phone_e164,
            email=request.email.lower() if request.email else None,
            insurance_status=request.insurance_status,
            insurance_name=request.insurance_name,
            insurance_code=request.insurance_code,
            created_by_id=actor_id,
            updated_by_id=actor_id,
        )
        self.db.add(patient)
        self.db.flush()

        identifier = rodne_number or self._next_temporary_identifier()
        self._add_identifier(
            patient.id,
            "rodne_number" if rodne_number else "temporary",
            identifier,
            actor_id,
        )

        if request.address is not None:
            self._upsert_address(patient.id, request.address, actor_id)
        for contact in request.emergency_contacts:
            self._add_emergency_contact(patient.id, contact, actor_id)

        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="patient.created",
            patient_id=patient.id,
            object_type="patient",
            object_id=patient.id,
            changed_fields=sorted(request.model_fields_set),
        )
        self.db.commit()
        return self.get_patient(patient.id)

    def update_patient(
        self,
        patient_id: UUID,
        request: UpdatePatientRequest,
        actor_id: UUID,
    ) -> PatientDetail:
        patient = self._get_patient(patient_id)
        changes = request.model_dump(
            exclude_unset=True,
            exclude={"rodne_number"},
        )
        if request.rodne_number is not None:
            self._replace_temporary_identifier(
                patient.id,
                request.rodne_number,
                actor_id,
            )

        email = changes.get("email")
        if email is not None:
            changes["email"] = email.lower()
        citizenship = changes.get("citizenship_country_code")
        if citizenship is not None:
            changes["citizenship_country_code"] = citizenship.upper()

        for field_name, value in changes.items():
            setattr(patient, field_name, value)
        patient.updated_by_id = actor_id

        self._validate_insurance(
            patient.insurance_status,
            patient.insurance_name,
            patient.insurance_code,
        )
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="patient.updated",
            patient_id=patient.id,
            object_type="patient",
            object_id=patient.id,
            changed_fields=sorted(request.model_fields_set),
        )
        self.db.commit()
        return self.get_patient(patient.id)

    def upsert_address(
        self,
        patient_id: UUID,
        request: PatientAddressRequest,
        actor_id: UUID,
    ) -> PatientDetail:
        self._get_patient(patient_id)
        self._upsert_address(patient_id, request, actor_id)
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="patient.address_updated",
            patient_id=patient_id,
            object_type="patient",
            object_id=patient_id,
            changed_fields=sorted(request.model_fields_set),
        )
        self.db.commit()
        return self.get_patient(patient_id)

    def add_emergency_contact(
        self,
        patient_id: UUID,
        request: EmergencyContactRequest,
        actor_id: UUID,
    ) -> PatientDetail:
        self._get_patient(patient_id)
        self._add_emergency_contact(patient_id, request, actor_id)
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="patient.emergency_contact_added",
            patient_id=patient_id,
            object_type="patient",
            object_id=patient_id,
        )
        self.db.commit()
        return self.get_patient(patient_id)

    def deactivate_emergency_contact(
        self,
        patient_id: UUID,
        contact_id: UUID,
        actor_id: UUID,
    ) -> None:
        contact = self.db.scalar(
            select(PatientEmergencyContact).where(
                PatientEmergencyContact.id == contact_id,
                PatientEmergencyContact.patient_id == patient_id,
            )
        )
        if contact is None:
            raise NotFoundError("Emergency contact not found")
        contact.is_active = False
        contact.updated_by_id = actor_id
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="patient.emergency_contact_deactivated",
            patient_id=patient_id,
            object_type="patient_emergency_contact",
            object_id=contact.id,
        )
        self.db.commit()

    def deactivate_patient(self, patient_id: UUID, actor_id: UUID) -> None:
        patient = self._get_patient(patient_id)
        patient.is_active = False
        patient.updated_by_id = actor_id
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="patient.deactivated",
            patient_id=patient.id,
            object_type="patient",
            object_id=patient.id,
        )
        self.db.commit()

    def _get_patient(self, patient_id: UUID) -> Patient:
        patient = self.db.get(Patient, patient_id)
        if patient is None:
            raise NotFoundError("Patient not found")
        return patient

    def _next_temporary_identifier(self) -> str:
        value = self.db.execute(
            select(func.nextval("patient_temporary_identifier_seq"))
        ).scalar_one()
        candidate = f"TEMP-{int(value):07d}"
        while self.db.scalar(
            select(PatientIdentifier.id).where(
                PatientIdentifier.identifier_type == "temporary",
                PatientIdentifier.identifier_value == candidate,
                PatientIdentifier.is_active.is_(True),
            )
        ):
            value += 1
            candidate = f"TEMP-{value:07d}"
        return candidate

    def _add_identifier(
        self,
        patient_id: UUID,
        identifier_type: str,
        value: str,
        actor_id: UUID,
    ) -> None:
        existing = self.db.scalar(
            select(PatientIdentifier.patient_id).where(
                PatientIdentifier.identifier_type == identifier_type,
                PatientIdentifier.identifier_value == value,
                PatientIdentifier.is_active.is_(True),
            )
        )
        if existing is not None:
            raise ConflictError("This patient identifier is already in use")
        self.db.add(
            PatientIdentifier(
                patient_id=patient_id,
                identifier_type=identifier_type,
                identifier_value=value,
                changed_by_id=actor_id,
            )
        )

    def _replace_temporary_identifier(
        self,
        patient_id: UUID,
        raw_rodne_number: str,
        actor_id: UUID,
    ) -> None:
        rodne_number = self._normalize_rodne_number(raw_rodne_number)
        if rodne_number is None:
            raise ValidationError("Rodné číslo cannot be empty")
        matching_identifier = self.db.scalar(
            select(PatientIdentifier.patient_id).where(
                PatientIdentifier.patient_id == patient_id,
                PatientIdentifier.identifier_type == "rodne_number",
                PatientIdentifier.identifier_value == rodne_number,
                PatientIdentifier.is_active.is_(True),
            )
        )
        if matching_identifier is not None:
            return
        self.db.execute(
            update(PatientIdentifier)
            .where(
                PatientIdentifier.patient_id == patient_id,
                PatientIdentifier.identifier_type.in_(
                    ("rodne_number", "temporary")
                ),
                PatientIdentifier.is_active.is_(True),
                PatientIdentifier.identifier_value != rodne_number,
            )
            .values(is_active=False, changed_by_id=actor_id)
        )
        self.db.flush()
        self._add_identifier(
            patient_id,
            "rodne_number",
            rodne_number,
            actor_id,
        )

    def _upsert_address(
        self,
        patient_id: UUID,
        request: PatientAddressRequest,
        actor_id: UUID,
    ) -> None:
        address = self.db.scalar(
            select(PatientAddress).where(PatientAddress.patient_id == patient_id)
        )
        values = request.model_dump()
        if values["country_code"] is not None:
            values["country_code"] = values["country_code"].upper()
        if address is None:
            address = PatientAddress(
                patient_id=patient_id,
                updated_by_id=actor_id,
                **values,
            )
            self.db.add(address)
        else:
            for field_name, value in values.items():
                setattr(address, field_name, value)
            address.updated_by_id = actor_id

    def _add_emergency_contact(
        self,
        patient_id: UUID,
        request: EmergencyContactRequest,
        actor_id: UUID,
    ) -> None:
        self.db.add(
            PatientEmergencyContact(
                patient_id=patient_id,
                first_name=request.first_name.strip(),
                last_name=request.last_name.strip(),
                relationship=request.relationship.strip(),
                phone_e164=request.phone_e164,
                updated_by_id=actor_id,
            )
        )

    @staticmethod
    def _normalize_rodne_number(value: str | None) -> str | None:
        if value is None:
            return None
        compact = value.strip().replace(" ", "")
        if not re.fullmatch(r"[0-9]{6}/[0-9]{3,4}", compact):
            raise ValidationError("Rodné číslo must use YYMMDD/XXXX format")
        digits = compact.replace("/", "")
        if len(digits) == 10 and int(digits) % 11 != 0:
            raise ValidationError("Rodné číslo checksum is invalid")
        return compact

    @staticmethod
    def _validate_insurance(
        status: str,
        insurance_name: str | None,
        insurance_code: str | None,
    ) -> None:
        if status == "present" and not insurance_name and not insurance_code:
            raise ValidationError(
                "Insurance name or code is required when insurance is present"
            )
