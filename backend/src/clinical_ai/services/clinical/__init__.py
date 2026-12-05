from clinical_ai.services.clinical.profiles import ClinicalProfileOperations
from clinical_ai.services.clinical.records import MedicalRecordOperations
from clinical_ai.services.clinical.visits import VisitOperations
from clinical_ai.services.clinical.shared import ClinicalServiceBase


class ClinicalService(
    VisitOperations,
    MedicalRecordOperations,
    ClinicalProfileOperations,
    ClinicalServiceBase,
):
    """Facade for the clinical workflow services."""

