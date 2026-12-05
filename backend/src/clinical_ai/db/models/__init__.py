"""ORM model registration grouped by domain."""

from clinical_ai.db.models.audit import AuditEvent
from clinical_ai.db.models.clinical import (
    Allergy,
    AllergyProfile,
    MedicalRecord,
    MedicalRecordAmendment,
    Therapy,
    VisitClinicalSnapshot,
    VitalSign,
)
from clinical_ai.db.models.patient import (
    Patient,
    PatientAddress,
    PatientEmergencyContact,
    PatientIdentifier,
)
from clinical_ai.db.models.scheduling import (
    Appointment,
    AppointmentHistory,
    Visit,
    VisitStatusHistory,
)
from clinical_ai.db.models.user import Role, User, UserSession

__all__ = [
    "Allergy",
    "AllergyProfile",
    "Appointment",
    "AppointmentHistory",
    "AuditEvent",
    "MedicalRecord",
    "MedicalRecordAmendment",
    "Patient",
    "PatientAddress",
    "PatientEmergencyContact",
    "PatientIdentifier",
    "Role",
    "Therapy",
    "User",
    "UserSession",
    "Visit",
    "VisitClinicalSnapshot",
    "VisitStatusHistory",
    "VitalSign",
]
