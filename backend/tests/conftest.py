import os
from collections.abc import Generator

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

TEST_DATABASE_URL = (
    "postgresql+psycopg://clinical:clinical@db:5432/clinical_nis_test"
)
ADMIN_DATABASE_URL = (
    "postgresql+psycopg://clinical:clinical@db:5432/clinical_nis"
)

os.environ["DATABASE_URL"] = TEST_DATABASE_URL

from clinical_ai.core.database import get_db  # noqa: E402
from clinical_ai.main import app  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def test_database() -> Generator[None, None, None]:
    admin_engine = create_engine(
        ADMIN_DATABASE_URL,
        isolation_level="AUTOCOMMIT",
    )
    with admin_engine.connect() as connection:
        connection.execute(
            text(
                """
                SELECT pg_terminate_backend(pid)
                FROM pg_stat_activity
                WHERE datname = 'clinical_nis_test'
                  AND pid <> pg_backend_pid()
                """
            )
        )
        connection.execute(text("DROP DATABASE IF EXISTS clinical_nis_test"))
        connection.execute(text("CREATE DATABASE clinical_nis_test"))

    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", TEST_DATABASE_URL)
    command.upgrade(config, "head")
    yield

    with admin_engine.connect() as connection:
        connection.execute(
            text(
                """
                SELECT pg_terminate_backend(pid)
                FROM pg_stat_activity
                WHERE datname = 'clinical_nis_test'
                  AND pid <> pg_backend_pid()
                """
            )
        )
        connection.execute(text("DROP DATABASE IF EXISTS clinical_nis_test"))
    admin_engine.dispose()


@pytest.fixture
def db_session(test_database: None) -> Generator[Session, None, None]:
    engine = create_engine(TEST_DATABASE_URL, pool_pre_ping=True)
    session_factory = sessionmaker(
        bind=engine,
        autoflush=False,
        expire_on_commit=False,
    )
    with engine.begin() as connection:
        connection.execute(
            text(
                """
                TRUNCATE TABLE
                    audit_events,
                    medical_record_amendments,
                    vital_signs,
                    visit_clinical_snapshots,
                    visit_status_history,
                    medical_records,
                    visits,
                    appointment_history,
                    appointments,
                    therapies,
                    allergies,
                    allergy_profiles,
                    patient_emergency_contacts,
                    patient_addresses,
                    patient_identifiers,
                    patients,
                    user_sessions,
                    users
                RESTART IDENTITY CASCADE
                """
            )
        )

    with session_factory() as session:
        yield session
    engine.dispose()


@pytest.fixture
def client(db_session: Session) -> Generator[TestClient, None, None]:
    def override_get_db() -> Generator[Session, None, None]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
