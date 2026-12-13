from datetime import datetime, timedelta, timezone
from typing import Any
import bcrypt
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.errors import ForbiddenError, UnauthorizedError
from app.models.user import User, UserRole

bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(plain_password: str) -> str:
    password_bytes = plain_password.encode("utf-8")
    salt = bcrypt.gensalt(rounds=get_settings().bcrypt_rounds)
    hashed_bytes = bcrypt.hashpw(password_bytes, salt)
    return hashed_bytes.decode("utf-8")


def verify_password(plain_password: str, password_hash: str) -> bool:
    return bcrypt.checkpw(
        plain_password.encode("utf-8"),
        password_hash.encode("utf-8"),
    )


def create_access_token(user_id: int, role: str, expires_delta: timedelta | None = None) -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    lifetime = expires_delta if expires_delta is not None else timedelta(minutes=settings.jwt_expire_minutes)
    payload = {
        "sub": str(user_id),
        "role": role,
        "iat": now,
        "exp": now + lifetime,
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> dict[str, Any]:
    settings = get_settings()
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret,
            algorithms=[settings.jwt_algorithm],
        )
        return payload
    except jwt.PyJWTError as error:
        raise UnauthorizedError(
            code="INVALID_TOKEN",
            message="Invalid or expired authentication token.",
        ) from error


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    session: Session = Depends(get_db),
) -> User:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise UnauthorizedError(
            code="AUTHENTICATION_REQUIRED",
            message="Authentication token is required.",
        )

    payload = decode_access_token(credentials.credentials)
    raw_user_id = payload.get("sub")
    if raw_user_id is None:
        raise UnauthorizedError(
            code="INVALID_TOKEN",
            message="Authentication token payload is invalid.",
        )

    try:
        user_id = int(raw_user_id)
    except ValueError as error:
        raise UnauthorizedError(
            code="INVALID_TOKEN",
            message="Authentication token subject is invalid.",
        ) from error

    user = session.get(User, user_id)
    if user is None:
        raise UnauthorizedError(
            code="USER_NOT_FOUND",
            message="Authenticated user no longer exists.",
        )
    return user


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != UserRole.ADMIN.value:
        raise ForbiddenError(
            code="ADMIN_REQUIRED",
            message="Administrator access is required for this action.",
        )
    return current_user
