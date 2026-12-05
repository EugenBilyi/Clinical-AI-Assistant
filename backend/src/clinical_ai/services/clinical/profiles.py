from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select

from clinical_ai.core.errors import ConflictError, NotFoundError
from clinical_ai.db.models import Allergy, AllergyProfile, Therapy
from clinical_ai.schemas.clinical import (
    AllergyRequest,
    ClinicalProfileResponse,
    TherapyRequest,
)
from clinical_ai.services.audit import AuditService


class ClinicalProfileOperations:
    def get_clinical_profile(self, patient_id: UUID) -> ClinicalProfileResponse:
        self._ensure_patient(patient_id)
        profile = self.db.scalar(
            select(AllergyProfile).where(AllergyProfile.patient_id == patient_id)
        )
        allergies = self.db.scalars(
            select(Allergy).where(
                Allergy.patient_id == patient_id,
                Allergy.is_active.is_(True),
            )
        ).all()
        therapies = self.db.scalars(
            select(Therapy)
            .where(Therapy.patient_id == patient_id)
            .order_by(Therapy.start_date.desc())
        ).all()
        return ClinicalProfileResponse(
            allergy_profile={
                "status": profile.status if profile else "unknown",
                "allergies": allergies,
            },
            therapies=therapies,
        )

    def add_allergy(
        self,
        patient_id: UUID,
        request: AllergyRequest,
        actor_id: UUID,
    ) -> ClinicalProfileResponse:
        self._ensure_patient(patient_id)
        allergy = Allergy(
            patient_id=patient_id,
            updated_by_id=actor_id,
            **request.model_dump(),
        )
        self.db.add(allergy)
        profile = self.db.scalar(
            select(AllergyProfile).where(AllergyProfile.patient_id == patient_id)
        )
        if profile is None:
            profile = AllergyProfile(
                patient_id=patient_id,
                status="allergies_known",
                updated_by_id=actor_id,
            )
            self.db.add(profile)
        else:
            profile.status = "allergies_known"
            profile.updated_by_id = actor_id
        self.db.flush()
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="allergy.added",
            patient_id=patient_id,
            object_type="allergy",
            object_id=allergy.id,
            changed_fields=["allergen", "reaction", "duration_years"],
        )
        self.db.commit()
        return self.get_clinical_profile(patient_id)

    def set_allergy_profile_status(
        self,
        patient_id: UUID,
        status: str,
        actor_id: UUID,
    ) -> ClinicalProfileResponse:
        active_allergies = self.db.scalar(
            select(Allergy.id).where(
                Allergy.patient_id == patient_id,
                Allergy.is_active.is_(True),
            )
        )
        if status == "no_known_allergies" and active_allergies is not None:
            raise ConflictError(
                "Active allergies must be deactivated before selecting "
                "no_known_allergies"
            )
        if status == "allergies_known" and active_allergies is None:
            raise ConflictError(
                "Add at least one allergy before using allergies_known"
            )

        self._ensure_patient(patient_id)
        profile = self.db.scalar(
            select(AllergyProfile).where(AllergyProfile.patient_id == patient_id)
        )
        if profile is None:
            profile = AllergyProfile(
                patient_id=patient_id,
                status=status,
                updated_by_id=actor_id,
            )
            self.db.add(profile)
        else:
            profile.status = status
            profile.updated_by_id = actor_id
        self.db.flush()
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="allergy_profile.updated",
            patient_id=patient_id,
            object_type="allergy_profile",
            object_id=profile.id,
            changed_fields=["status"],
        )
        self.db.commit()
        return self.get_clinical_profile(patient_id)

    def deactivate_allergy(
        self,
        patient_id: UUID,
        allergy_id: UUID,
        actor_id: UUID,
    ) -> None:
        allergy = self.db.scalar(
            select(Allergy).where(
                Allergy.id == allergy_id,
                Allergy.patient_id == patient_id,
            )
        )
        if allergy is None:
            raise NotFoundError("Allergy not found")
        allergy.is_active = False
        allergy.updated_by_id = actor_id
        remaining = self.db.scalar(
            select(Allergy.id).where(
                Allergy.patient_id == patient_id,
                Allergy.is_active.is_(True),
                Allergy.id != allergy.id,
            )
        )
        if remaining is None:
            profile = self.db.scalar(
                select(AllergyProfile).where(
                    AllergyProfile.patient_id == patient_id
                )
            )
            if profile is not None:
                profile.status = "no_known_allergies"
                profile.updated_by_id = actor_id
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="allergy.deactivated",
            patient_id=patient_id,
            object_type="allergy",
            object_id=allergy.id,
        )
        self.db.commit()

    def add_therapy(
        self,
        patient_id: UUID,
        request: TherapyRequest,
        actor_id: UUID,
    ) -> ClinicalProfileResponse:
        self._ensure_patient(patient_id)
        self._validate_therapy_dates(request.start_date, request.end_date)
        therapy = Therapy(
            patient_id=patient_id,
            updated_by_id=actor_id,
            **request.model_dump(),
        )
        self.db.add(therapy)
        self.db.flush()
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="therapy.added",
            patient_id=patient_id,
            object_type="therapy",
            object_id=therapy.id,
            changed_fields=sorted(request.model_fields_set),
        )
        self.db.commit()
        return self.get_clinical_profile(patient_id)

    def change_therapy_status(
        self,
        patient_id: UUID,
        therapy_id: UUID,
        status: str,
        end_reason: str | None,
        actor_id: UUID,
    ) -> ClinicalProfileResponse:
        therapy = self.db.scalar(
            select(Therapy).where(
                Therapy.id == therapy_id,
                Therapy.patient_id == patient_id,
            )
        )
        if therapy is None:
            raise NotFoundError("Therapy not found")
        therapy.status = status
        if status in {"completed", "cancelled"}:
            therapy.end_date = therapy.end_date or datetime.now(timezone.utc).date()
            therapy.end_reason = end_reason
        therapy.updated_by_id = actor_id
        AuditService(self.db).record(
            actor_id=actor_id,
            event_type="therapy.status_changed",
            patient_id=patient_id,
            object_type="therapy",
            object_id=therapy.id,
            changed_fields=["status", "end_date", "end_reason"],
        )
        self.db.commit()
        return self.get_clinical_profile(patient_id)
