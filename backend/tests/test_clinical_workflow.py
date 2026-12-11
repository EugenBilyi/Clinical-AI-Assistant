from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from tests.helpers import PASSWORD, create_patient, create_user, login


def test_complete_appointment_visit_and_audit_workflow(
    client: TestClient,
    db_session: Session,
) -> None:
    administrator = create_user(db_session, "administrator")
    registrar = create_user(db_session, "registrar")
    doctor = create_user(db_session, "doctor")
    other_doctor = create_user(db_session, "doctor", email="other.doctor@example.com")
    login(client, registrar.email)
    assert len(client.get("/api/users/doctors").json()) == 2
    patient_id = create_patient(client)

    appointment_start = datetime.now(timezone.utc) + timedelta(days=20)
    appointment = client.post(
        "/api/appointments",
        json={
            "patient_id": str(patient_id),
            "doctor_id": str(doctor.id),
            "start_at": appointment_start.isoformat(),
            "duration_minutes": 30,
            "reason": "Follow-up consultation",
        },
    )
    assert appointment.status_code == 201, appointment.text
    appointment_id = appointment.json()["id"]

    past_reschedule = client.patch(
        f"/api/appointments/{appointment_id}",
        json={
            "start_at": (datetime.now(timezone.utc) - timedelta(days=1)).isoformat(),
            "change_reason": "Reschedule",
        },
    )
    assert past_reschedule.status_code == 422
    assert client.get(f"/api/appointments/{appointment_id}").json()["start_at"] == (
        appointment.json()["start_at"]
    )

    arrived = client.post(
        f"/api/appointments/{appointment_id}/status",
        json={"status": "arrived"},
    )
    assert arrived.status_code == 200, arrived.text

    overlap = client.post(
        "/api/appointments",
        json={
            "patient_id": str(patient_id),
            "doctor_id": str(doctor.id),
            "start_at": (
                appointment_start + timedelta(minutes=15)
            ).isoformat(),
            "duration_minutes": 30,
            "reason": "Overlapping appointment",
        },
    )
    assert overlap.status_code == 409

    client.post("/api/auth/logout")
    login(client, doctor.email)
    client.post("/api/auth/logout")
    login(client, other_doctor.email)
    assert client.post(
        "/api/visits",
        json={"appointment_id": appointment_id},
    ).status_code == 409
    client.post("/api/auth/logout")
    login(client, doctor.email)
    visit = client.post(
        "/api/visits",
        json={"appointment_id": appointment_id},
    )
    assert visit.status_code == 201, visit.text
    visit_id = visit.json()["id"]
    unrelated_visit = client.post(
        "/api/visits", json={"patient_id": str(patient_id)}
    )
    assert unrelated_visit.status_code == 201, unrelated_visit.text
    matching_visits = client.get(
        "/api/visits", params={"appointment_id": appointment_id}
    )
    assert matching_visits.status_code == 200
    assert [item["id"] for item in matching_visits.json()] == [visit_id]

    client.post("/api/auth/logout")
    login(client, other_doctor.email)
    assert client.get(
        "/api/visits", params={"appointment_id": appointment_id}
    ).json() == []
    assert client.get(f"/api/visits/{visit_id}").status_code == 403
    assert client.get(
        f"/api/visits/{visit_id}/medical-record"
    ).status_code == 403
    client.post("/api/auth/logout")
    login(client, doctor.email)

    vital_sign = client.post(
        f"/api/visits/{visit_id}/vital-signs",
        json={
            "systolic_blood_pressure": 120,
            "diastolic_blood_pressure": 80,
            "pulse": 70,
            "height_cm": 175,
            "weight_kg": 72.5,
        },
    )
    assert vital_sign.status_code == 201, vital_sign.text

    record_data = {
        "complaints": "Recurring headache",
        "anamnesis": "Symptoms for one week",
        "examination": "No acute neurological findings",
        "diagnosis_text": "Tension headache",
        "diagnosis_icd10_code": "G44.2",
        "recommendations": "Hydration and follow-up",
    }
    record = client.put(
        f"/api/visits/{visit_id}/medical-record",
        json=record_data,
    )
    assert record.status_code == 200, record.text
    completed_record = client.post(
        f"/api/visits/{visit_id}/medical-record/complete",
    )
    assert completed_record.status_code == 200, completed_record.text

    completed_visit = client.post(
        f"/api/visits/{visit_id}/status",
        json={"status": "completed"},
    )
    assert completed_visit.status_code == 200, completed_visit.text
    assert completed_visit.json()["status"] == "completed"
    assert client.get(f"/api/appointments/{appointment_id}").json()[
        "status"
    ] == "fulfilled"

    amendment = client.post(
        f"/api/visits/{visit_id}/medical-record/amend",
        json={
            "recommendations": "Hydration and neurological follow-up",
            "amendment_reason": "Clarification",
        },
    )
    assert amendment.status_code == 200, amendment.text

    completed_save = client.put(
        f"/api/visits/{visit_id}/medical-record",
        json={"recommendations": "Invalid direct overwrite"},
    )
    assert completed_save.status_code == 409

    late_vital_sign = client.post(
        f"/api/visits/{visit_id}/vital-signs",
        json={"pulse": 80},
    )
    assert late_vital_sign.status_code == 409

    client.post("/api/auth/logout")
    response = client.post(
        "/api/auth/login",
        json={"email": administrator.email, "password": PASSWORD},
    )
    assert response.status_code == 200
    audit = client.get(
        "/api/audit",
        params={"patient_id": str(patient_id), "limit": 200},
    )
    assert audit.status_code == 200, audit.text
    event_types = {event["event_type"] for event in audit.json()}
    assert "patient.created" in event_types
    assert "visit.created" in event_types
    assert "medical_record.completed" in event_types
    assert "medical_record.amended" in event_types
