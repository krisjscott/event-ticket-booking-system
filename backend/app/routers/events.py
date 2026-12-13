from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.event import EventCreateRequest, EventResponse
from app.security import require_admin
from app.services.events import create_event

router = APIRouter(prefix="/api/events", tags=["events"])


@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event_endpoint(
    request_data: EventCreateRequest,
    session: Session = Depends(get_db),
    _admin_user: User = Depends(require_admin),
) -> EventResponse:
    created_event = create_event(session=session, request_data=request_data)
    return EventResponse.model_validate(created_event)
