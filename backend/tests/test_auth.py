from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session


def test_register_creates_user_with_hashed_password_and_returns_token(
    client: TestClient,
    db_session: Session,
) -> None:
    from app.models.user import User

    response = client.post(
        "/api/auth/register",
        json={
            "name": "Aarav Sharma",
            "email": "Aarav.Sharma@Example.com",
            "password": "Password123!",
        },
    )

    assert response.status_code == 201
    body = response.json()
    assert isinstance(body["token"], str)
    assert len(body["token"]) > 20
    assert body["user"]["name"] == "Aarav Sharma"
    assert body["user"]["email"] == "aarav.sharma@example.com"
    assert body["user"]["role"] == "USER"
    assert "password" not in body["user"]
    assert "passwordHash" not in body["user"]

    saved_user = db_session.scalar(select(User).where(User.email == "aarav.sharma@example.com"))
    assert saved_user is not None
    assert saved_user.password_hash != "Password123!"
    assert saved_user.password_hash.startswith("$2b$")


def test_register_rejects_duplicate_email_case_insensitively(client: TestClient) -> None:
    first_response = client.post(
        "/api/auth/register",
        json={
            "name": "Priya Nair",
            "email": "priya@example.com",
            "password": "Password123!",
        },
    )
    assert first_response.status_code == 201

    duplicate_response = client.post(
        "/api/auth/register",
        json={
            "name": "Priya Duplicate",
            "email": "PRIYA@example.com",
            "password": "AnotherPassword123!",
        },
    )

    assert duplicate_response.status_code == 409
    assert duplicate_response.json()["error"]["code"] == "EMAIL_ALREADY_EXISTS"


def test_register_rejects_short_password_and_invalid_email(client: TestClient) -> None:
    short_password_response = client.post(
        "/api/auth/register",
        json={
            "name": "Rohan Verma",
            "email": "rohan@example.com",
            "password": "short",
        },
    )
    assert short_password_response.status_code == 400
    assert short_password_response.json()["error"]["code"] == "VALIDATION_ERROR"

    bad_email_response = client.post(
        "/api/auth/register",
        json={
            "name": "Rohan Verma",
            "email": "not-an-email",
            "password": "ValidPassword123!",
        },
    )
    assert bad_email_response.status_code == 400
    assert bad_email_response.json()["error"]["code"] == "VALIDATION_ERROR"
