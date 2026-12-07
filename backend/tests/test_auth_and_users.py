from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from tests.helpers import PASSWORD, create_user, login


def test_auth_password_change_and_rbac(
    client: TestClient,
    db_session: Session,
) -> None:
    administrator = create_user(db_session, "administrator")
    doctor = create_user(db_session, "doctor")
    administrator.must_change_password = True
    db_session.commit()

    login(client, administrator.email)
    assert client.get("/api/users").status_code == 403

    too_long = client.patch(
        "/api/auth/profile",
        json={"display_name": "x" * 31},
    )
    assert too_long.status_code == 422
    renamed = client.patch(
        "/api/auth/profile",
        json={
            "display_name": "Dr. Administrator",
            "date_format": "DD/MM/YYYY",
        },
    )
    assert renamed.status_code == 200
    assert renamed.json()["display_name"] == "Dr. Administrator"
    assert renamed.json()["date_format"] == "DD/MM/YYYY"

    response = client.post(
        "/api/auth/change-password",
        json={
            "current_password": PASSWORD,
            "new_password": "NewAdmin123!",
        },
    )
    assert response.status_code == 200
    assert client.get("/api/auth/me").status_code == 401

    response = client.post(
        "/api/auth/login",
        json={
            "email": administrator.email,
            "password": "NewAdmin123!",
        },
    )
    assert response.status_code == 200
    assert client.get("/api/users").status_code == 200

    client.post("/api/auth/logout")
    login(client, doctor.email)
    assert client.get("/api/users").status_code == 403


def test_admin_creates_user_and_resets_password(
    client: TestClient,
    db_session: Session,
) -> None:
    administrator = create_user(db_session, "administrator")
    login(client, administrator.email)

    created = client.post(
        "/api/users",
        json={
            "email": "new.registrar@example.com",
            "first_name": "New",
            "last_name": "Registrar",
            "role_code": "registrar",
            "temporary_password": PASSWORD,
        },
    )
    assert created.status_code == 201, created.text
    assert created.json()["must_change_password"] is True

    user_id = created.json()["id"]
    reset = client.post(
        f"/api/users/{user_id}/reset-password",
        json={"temporary_password": "AnotherPass123!"},
    )
    assert reset.status_code == 200
    assert client.post(
        f"/api/users/{user_id}/deactivate",
    ).status_code == 200
