from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select

from clinical_ai.core.errors import (
    AuthorizationError,
    ConflictError,
    NotFoundError,
    ValidationError,
)
from clinical_ai.db.models import (
    MedicalRecord,
    MedicalRecordAmendment,
    VitalSign,
)
from clinical_ai.schemas.clinical import (
    MedicalRecordResponse,
    SaveMedicalRecordRequest,
    VitalSignRequest,
    VitalSignResponse,
)
from clinical_ai.services.audit import AuditService


class MedicalRecordOperations:
    def get_medical_record(
        self,
        visit_id: UUID,
        actor_id: UUID,
    ) -> MedicalRecordResponse:
        self._ensure_visit_doctor(self._get_visit(visit_id), actor_id)
        record = self.db.scalar(
            select(MedicalRecord).where(MedicalRecord.visit_id == visit_id)
        )
        if record is None:
            raise NotFoundError("Medical record not found")
        return MedicalRecordResponse.model_validate(record)

    def save_medical_record(
        self,
        visit_id: UUID,
        request: SaveMedicalRecordRequest,
        actor_id: UUID,
    ) -> MedicalRecordResponse:
        visit = self._get_visit_for_update(visit_id)
        self._ensure_visit_doctor(visit, actor_id)
        if visit.status not in {"in_progress", "on_hold"}:
            raise ConflictError(
                "Medical record can only be completed during an active visit"
            )
        if visit.status not in {"in_progress", "on_hold"}:
            raise ConflictError("Medical record can only be edited during a visit")

        record = self.db.scalar(
            select(MedicalRecord).where(MedicalRecord.visit_id == visit.id)
        )
        fields = request.model_dump(
            exclude_unset=True,
            exclude={"amendment_reason"},
        )
        if record is None:
            record = MedicalRecord(
                visit_id=visit.id,
                patient_id=visit.patient_id,
                author_id=actor_id,
                **fields,
            )
            self.db.add(record)
        else:
            if record.status == "completed":
                raise ConflictError(
                    "Completed records can only be changed through amendment"
                )
            if record.author_id != actor_id:
                raise AuthorizationError(
                    "Only the record author can edit this medical record"
                )
            for field_name, value in fields.items():
                setattr(record, field_name, value)
        self.db.flush()
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="medical_record.saved",
            patient_id=visit.patient_id,
            object_type="medical_record",
            object_id=record.id,
            changed_fields=sorted(fields),
        )
        self.db.commit()
        self.db.refresh(record)
        return MedicalRecordResponse.model_validate(record)

    def complete_medical_record(
        self,
        visit_id: UUID,
        actor_id: UUID,
    ) -> MedicalRecordResponse:
        visit = self._get_visit_for_update(visit_id)
        self._ensure_visit_doctor(visit, actor_id)
        record = self.db.scalar(
            select(MedicalRecord).where(MedicalRecord.visit_id == visit.id)
        )
        if record is None:
            raise NotFoundError("Save a medical record before completing it")
        if record.author_id != actor_id:
            raise AuthorizationError(
                "Only the record author can complete this medical record"
            )
        self._validate_complete_record(record)
        record.status = "completed"
        record.completed_at = datetime.now(timezone.utc)
        record.completed_by_id = actor_id
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="medical_record.completed",
            patient_id=visit.patient_id,
            object_type="medical_record",
            object_id=record.id,
            changed_fields=["status", "completed_at", "completed_by_id"],
        )
        self.db.commit()
        self.db.refresh(record)
        return MedicalRecordResponse.model_validate(record)

    def amend_medical_record(
        self,
        visit_id: UUID,
        request: SaveMedicalRecordRequest,
        actor_id: UUID,
    ) -> MedicalRecordResponse:
        visit = self._get_visit_for_update(visit_id)
        record = self.db.scalar(
            select(MedicalRecord).where(MedicalRecord.visit_id == visit.id)
        )
        if record is None:
            raise NotFoundError("Medical record not found")
        if record.author_id != actor_id or record.status != "completed":
            raise AuthorizationError(
                "Only the author can amend a completed medical record"
            )
        fields = request.model_dump(
            exclude_unset=True,
            exclude={"amendment_reason"},
        )
        if not fields:
            raise ValidationError("At least one field must be amended")
        for field_name, new_value in fields.items():
            old_value = getattr(record, field_name)
            if old_value == new_value:
                continue
            self.db.add(
                MedicalRecordAmendment(
                    medical_record_id=record.id,
                    author_id=actor_id,
                    field_name=field_name,
                    old_value=str(old_value) if old_value is not None else None,
                    new_value=str(new_value) if new_value is not None else None,
                    reason=request.amendment_reason,
                )
            )
            setattr(record, field_name, new_value)
        self._validate_complete_record(record)
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="medical_record.amended",
            patient_id=visit.patient_id,
            object_type="medical_record",
            object_id=record.id,
            changed_fields=sorted(fields),
        )
        self.db.commit()
        self.db.refresh(record)
        return MedicalRecordResponse.model_validate(record)

    def list_vital_signs(
        self,
        visit_id: UUID,
        actor_id: UUID,
    ) -> list[VitalSignResponse]:
        self._ensure_visit_doctor(self._get_visit(visit_id), actor_id)
        rows = self.db.scalars(
            select(VitalSign)
            .where(VitalSign.visit_id == visit_id)
            .order_by(VitalSign.measured_at)
        ).all()
        return [self._vital_sign_response(row) for row in rows]

    def add_vital_sign(
        self,
        visit_id: UUID,
        request: VitalSignRequest,
        actor_id: UUID,
    ) -> VitalSignResponse:
        visit = self._get_visit_for_update(visit_id)
        self._ensure_visit_doctor(visit, actor_id)
        if visit.status not in {"in_progress", "on_hold"}:
            raise ConflictError(
                "Vital signs can only be added during an active visit"
            )
        values = request.model_dump()
        if not any(value is not None for value in values.values()):
            raise ValidationError("At least one vital sign is required")
        row = VitalSign(
            visit_id=visit.id,
            author_id=actor_id,
            **values,
        )
        self.db.add(row)
        self.db.flush()
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="vital_signs.created",
            patient_id=visit.patient_id,
            object_type="vital_signs",
            object_id=row.id,
            changed_fields=sorted(
                key for key, value in values.items() if value is not None
            ),
        )
        self.db.commit()
        self.db.refresh(row)
        return self._vital_sign_response(row)

    @staticmethod
    def _vital_sign_response(row: VitalSign) -> VitalSignResponse:
        return VitalSignResponse(
            id=row.id,
            visit_id=row.visit_id,
            systolic_blood_pressure=row.systolic_blood_pressure,
            diastolic_blood_pressure=row.diastolic_blood_pressure,
            pulse=row.pulse,
            height_cm=float(row.height_cm) if row.height_cm else None,
            weight_kg=float(row.weight_kg) if row.weight_kg else None,
            measured_at=row.measured_at,
            author_id=row.author_id,
        )
