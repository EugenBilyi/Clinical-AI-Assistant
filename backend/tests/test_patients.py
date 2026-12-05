from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from tests.helpers import create_patient, create_user, login, valid_rodne_number


def test_patient_creation_search_and_identifier_replacement(
    client: TestClient,
    db_session: Session,
) -> None:
    registrar = create_user(db_session, "registrar")
    login(client, registrar.email)
    patient_id = create_patient(client)

    detail = client.get(f"/api/patients/{patient_id}")
    assert detail.status_code == 200
    assert detail.json()["identifiers"][0]["identifier_type"] == "temporary"
    assert detail.json()["address"]["city"] == "Košice"

    search = client.get("/api/patients", params={"query": "Patient-one"})
    assert search.status_code == 200
    assert len(search.json()) == 1

    first_rodne_number = valid_rodne_number()
    updated = client.patch(
        f"/api/patients/{patient_id}",
        json={"rodne_number": first_rodne_number},
    )
    assert updated.status_code == 200, updated.text
    active = [item for item in updated.json()["identifiers"] if item["is_active"]]
    assert active[0]["identifier_type"] == "rodne_number"

    replacement = client.patch(
        f"/api/patients/{patient_id}",
        json={
            "rodne_number": valid_rodne_number(
                after=int(first_rodne_number[-4:])
            )
        },
    )
    assert replacement.status_code == 200, replacement.text
    active = [
        item
        for item in replacement.json()["identifiers"]
        if item["is_active"]
        and item["identifier_type"] == "rodne_number"
    ]
    assert len(active) == 1

    unchanged = client.patch(
        f"/api/patients/{patient_id}",
        json={
            "rodne_number": valid_rodne_number(
                after=int(first_rodne_number[-4:])
            )
        },
    )
    assert unchanged.status_code == 200, unchanged.text
    assert len(
        [
            item
            for item in unchanged.json()["identifiers"]
            if item["is_active"]
            and item["identifier_type"] == "rodne_number"
        ]
    ) == 1

    future_date = client.patch(
        f"/api/patients/{patient_id}",
        json={"date_of_birth": "2099-01-01"},
    )
    assert future_date.status_code == 422


def test_doctor_can_read_but_cannot_change_patient(
    client: TestClient,
    db_session: Session,
) -> None:
    registrar = create_user(db_session, "registrar")
    doctor = create_user(db_session, "doctor")
    login(client, registrar.email)
    patient_id = create_patient(client)
    client.post("/api/auth/logout")

    login(client, doctor.email)
    assert client.get(f"/api/patients/{patient_id}").status_code == 200
    assert client.patch(
        f"/api/patients/{patient_id}",
        json={"first_name": "Changed"},
    ).status_code == 403
