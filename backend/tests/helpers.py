from uuid import UUID

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from clinical_ai.core.security import hash_password
from clinical_ai.db.models import Role, User

PASSWORD = "TestPass123!"


def create_user(
    db: Session,
    role_code: str,
    *,
    email: str | None = None,
) -> User:
    role = db.query(Role).filter(Role.code == role_code).one()
    user = User(
        email=email or f"{role_code}@example.com",
        password_hash=hash_password(PASSWORD),
        first_name=role_code.title(),
        last_name="User",
        role_id=role.id,
        is_active=True,
        must_change_password=False,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def login(client: TestClient, email: str) -> None:
    response = client.post(
        "/api/auth/login",
        json={"email": email, "password": PASSWORD},
    )
    assert response.status_code == 200, response.text


def create_patient(
    client: TestClient,
    *,
    suffix: str = "one",
) -> UUID:
    response = client.post(
        "/api/patients",
        json={
            "first_name": f"Patient-{suffix}",
            "last_name": "Example",
            "date_of_birth": "1990-05-12",
            "gender": "unknown",
            "citizenship_country_code": "SK",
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
    return UUID(response.json()["id"])


def valid_rodne_number(*, after: int = 999) -> str:
    prefix = 900512
    for suffix in range(after + 1, 10000):
        number = int(f"{prefix}{suffix:04d}")
        if number % 11 == 0:
            return f"900512/{suffix:04d}"
    raise AssertionError("Unable to generate a valid rodné číslo")
