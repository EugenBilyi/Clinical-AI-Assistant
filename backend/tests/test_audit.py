from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from clinical_ai.db.models import Patient
from clinical_ai.services.audit import AuditService
from tests.helpers import create_patient, create_user, login


def test_audit_search_names_event_types_and_authorization(
    client: TestClient,
    db_session: Session,
) -> None:
    admin = create_user(db_session, "administrator")
    registrar = create_user(db_session, "registrar")
    registrar.first_name = "Ján"
    registrar.last_name = "Baláž"
    db_session.commit()
    login(client, registrar.email)
    patient_id = create_patient(client)
    patient = db_session.get(Patient, patient_id)
    assert patient is not None
    patient.first_name = "Žofia"
    patient.last_name = "Nováková"
    patient.is_active = False
    db_session.commit()

    assert client.get("/api/audit").status_code == 403
    assert client.get("/api/audit/event-types").status_code == 403
    client.post("/api/auth/logout")
    login(client, admin.email)
    AuditService(db_session).record(
        actor_id=admin.id,
        event_type="user.updated",
        object_type="user",
        object_id=registrar.id,
        changed_fields=["first_name"],
        commit=True,
    )
    AuditService(db_session).record(
        actor_id=None, event_type="custom.event", commit=True,
    )

    response = client.get("/api/audit", params={
        "actor_search": "balaz jan",
        "patient_search": "novakova zof",
        "event_type": "patient.created",
    })
    assert response.status_code == 200, response.text
    events = response.json()
    assert len(events) == 1
    assert events[0]["actor_name"] == "Ján Baláž"
    assert events[0]["actor_email"] == registrar.email
    assert events[0]["patient_name"] == "Žofia Nováková"
    assert events[0]["patient_id"] == str(patient_id)

    assert len(client.get("/api/audit", params={
        "actor_search": str(registrar.id),
        "patient_search": str(patient_id),
        "event_type": "patient.created",
    }).json()) == 1
    assert client.get("/api/audit", params={
        "patient_search": "%",
        "event_type": "patient.created",
    }).json() == []
    assert client.get("/api/audit", params={
        "patient_search": "other",
        "event_type": "patient.created",
    }).json() == []

    target = client.get("/api/audit", params={"event_type": "user.updated"}).json()
    assert target[0]["object_name"] == f"Ján Baláž ({registrar.email})"
    system = client.get("/api/audit", params={"event_type": "custom.event"}).json()
    assert system[0]["actor_name"] is None
    assert system[0]["patient_name"] is None
    types = client.get("/api/audit/event-types")
    assert types.status_code == 200
    assert {
        "patient.created", "user.updated", "custom.event", "therapy.added",
    } <= set(types.json())
