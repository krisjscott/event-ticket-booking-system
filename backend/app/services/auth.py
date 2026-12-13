from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.errors import ConflictError
from app.models.user import User, UserRole
from app.schemas.auth import AuthResponse, RegisterRequest, UserResponse
from app.security import create_access_token, hash_password


def register_user(session: Session, request_data: RegisterRequest) -> AuthResponse:
    clean_email = request_data.email.strip().lower()
    existing_user = session.scalar(select(User).where(User.email == clean_email))
    if existing_user is not None:
        raise ConflictError(
            code="EMAIL_ALREADY_EXISTS",
            message=f"An account with email {clean_email} already exists.",
        )

    new_user = User(
        name=request_data.name,
        email=clean_email,
        password_hash=hash_password(request_data.password),
        role=UserRole.USER.value,
    )
    session.add(new_user)
    try:
        session.commit()
    except IntegrityError as error:
        session.rollback()
        raise ConflictError(
            code="EMAIL_ALREADY_EXISTS",
            message=f"An account with email {clean_email} already exists.",
        ) from error

    session.refresh(new_user)
    token = create_access_token(user_id=new_user.id, role=new_user.role)
    return AuthResponse(token=token, user=UserResponse.model_validate(new_user))
