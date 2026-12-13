from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.auth import AuthResponse, LoginRequest, RegisterRequest, UserResponse
from app.security import get_current_user
from app.services.auth import login_user, register_user

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register_endpoint(
    request_data: RegisterRequest,
    session: Session = Depends(get_db),
) -> AuthResponse:
    return register_user(session=session, request_data=request_data)


@router.post("/login", response_model=AuthResponse)
def login_endpoint(
    request_data: LoginRequest,
    session: Session = Depends(get_db),
) -> AuthResponse:
    return login_user(session=session, request_data=request_data)


@router.get("/me", response_model=UserResponse)
def current_user_endpoint(current_user: User = Depends(get_current_user)) -> UserResponse:
    return UserResponse.model_validate(current_user)
