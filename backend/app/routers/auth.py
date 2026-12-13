from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.auth import AuthResponse, RegisterRequest
from app.services.auth import register_user

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register_endpoint(
    request_data: RegisterRequest,
    session: Session = Depends(get_db),
) -> AuthResponse:
    return register_user(session=session, request_data=request_data)
