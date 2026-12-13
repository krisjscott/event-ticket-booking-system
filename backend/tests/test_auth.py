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


def test_login_returns_token_and_user_for_valid_credentials(client: TestClient) -> None:
    client.post(
        "/api/auth/register",
        json={
            "name": "Meera Joshi",
            "email": "meera@example.com",
            "password": "Password123!",
        },
    )

    login_response = client.post(
        "/api/auth/login",
        json={
            "email": "MEERA@example.com",
            "password": "Password123!",
        },
    )

    assert login_response.status_code == 200
    body = login_response.json()
    assert isinstance(body["token"], str)
    assert body["user"]["email"] == "meera@example.com"
    assert body["user"]["name"] == "Meera Joshi"


def test_login_returns_same_401_error_for_wrong_password_and_unknown_email(client: TestClient) -> None:
    client.post(
        "/api/auth/register",
        json={
            "name": "Kabir Singh",
            "email": "kabir@example.com",
            "password": "Password123!",
        },
    )

    wrong_password_response = client.post(
        "/api/auth/login",
        json={
            "email": "kabir@example.com",
            "password": "WrongPassword999!",
        },
    )
    unknown_email_response = client.post(
        "/api/auth/login",
        json={
            "email": "nobody@example.com",
            "password": "Password123!",
        },
    )

    assert wrong_password_response.status_code == 401
    assert unknown_email_response.status_code == 401
    assert wrong_password_response.json()["error"] == unknown_email_response.json()["error"]
    assert wrong_password_response.json()["error"]["code"] == "INVALID_CREDENTIALS"


def test_current_user_route_rejects_missing_invalid_or_expired_token(
    client: TestClient,
    db_session: Session,
) -> None:
    from datetime import timedelta
    from app.models.user import User, UserRole
    from app.security import create_access_token, hash_password

    user = User(
        name="Ananya Rao",
        email="ananya@example.com",
        password_hash=hash_password("Password123!"),
        role=UserRole.USER.value,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    missing_token_response = client.get("/api/auth/me")
    assert missing_token_response.status_code == 401

    invalid_token_response = client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer invalid.token.value"},
    )
    assert invalid_token_response.status_code == 401

    expired_token = create_access_token(
        user_id=user.id,
        role=user.role,
        expires_delta=timedelta(seconds=-10),
    )
    expired_token_response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {expired_token}"},
    )
    assert expired_token_response.status_code == 401


def test_current_user_route_returns_authenticated_user(client: TestClient) -> None:
    register_response = client.post(
        "/api/auth/register",
        json={
            "name": "Vikram Malhotra",
            "email": "vikram@example.com",
            "password": "Password123!",
        },
    )
    token = register_response.json()["token"]

    profile_response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert profile_response.status_code == 200
    assert profile_response.json()["email"] == "vikram@example.com"
    assert profile_response.json()["role"] == "USER"


def test_require_admin_rejects_regular_user_and_allows_admin(db_session: Session) -> None:
    import pytest
    from app.errors import ForbiddenError
    from app.models.user import User, UserRole
    from app.security import hash_password, require_admin

    regular_user = User(
        name="Regular Member",
        email="member@example.com",
        password_hash=hash_password("Password123!"),
        role=UserRole.USER.value,
    )
    admin_user = User(
        name="Site Admin",
        email="admin@example.com",
        password_hash=hash_password("Password123!"),
        role=UserRole.ADMIN.value,
    )
    db_session.add_all([regular_user, admin_user])
    db_session.commit()

    with pytest.raises(ForbiddenError):
        require_admin(current_user=regular_user)

    verified_admin = require_admin(current_user=admin_user)
    assert verified_admin.email == "admin@example.com"


def test_register_rejects_multibyte_password_exceeding_72_utf8_bytes(client: TestClient) -> None:
    multibyte_password = "₹" * 30
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Neha Kulkarni",
            "email": "neha@example.com",
            "password": multibyte_password,
        },
    )
    assert response.status_code == 400
