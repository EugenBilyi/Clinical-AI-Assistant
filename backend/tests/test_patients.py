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


def test_patient_search_matches_partial_first_and_last_name(
    client: TestClient,
    db_session: Session,
) -> None:
    registrar = create_user(db_session, "registrar")
    login(client, registrar.email)
    response = client.post(
        "/api/patients",
        json={
            "first_name": "Jana",
            "last_name": "Baláž",
            "date_of_birth": "1990-05-12",
            "gender": "female",
            "phone_e164": "+421900000001",
            "insurance_status": "absent",
            "address": {
                "street": "Main",
                "house_number": "1",
                "city": "Košice",
                "postal_code": "04001",
                "country_code": "SK",
            },
        },
    )
    assert response.status_code == 201, response.text
    patient_id = response.json()["id"]

    for query_text in (
        "Jana Baláž",
        "Jana B",
        "Balaz",
        "Baláž Jana",
        "12.05.1990",
        "12.5.1990",
        "12/05/1990",
        "5/12/1990",
        "1990-05-12",
    ):
        response = client.get("/api/patients", params={"query": query_text})

        assert response.status_code == 200
        assert [item["id"] for item in response.json()] == [patient_id]


def test_patient_sorting_by_name_and_birth_date(
    client: TestClient,
    db_session: Session,
) -> None:
    registrar = create_user(db_session, "registrar")
    login(client, registrar.email)

    create_patient(client, suffix="zeta")
    payload = {
        "first_name": "Alpha",
        "last_name": "Patient",
        "date_of_birth": "1980-01-01",
        "gender": "unknown",
        "phone_e164": "+421900000002",
        "insurance_status": "absent",
        "address": {
            "street": "Main",
            "house_number": "2",
            "city": "Košice",
            "postal_code": "04001",
            "country_code": "SK",
        },
    }
    assert client.post("/api/patients", json=payload).status_code == 201

    by_name = client.get(
        "/api/patients",
        params={"sort_by": "name", "sort_order": "asc"},
    )
    assert [item["first_name"] for item in by_name.json()] == [
        "Alpha",
        "Patient-zeta",
    ]

    by_birth_date = client.get(
        "/api/patients",
        params={"sort_by": "date_of_birth", "sort_order": "asc"},
    )
    assert [item["date_of_birth"] for item in by_birth_date.json()] == [
        "1980-01-01",
        "1990-05-12",
    ]
