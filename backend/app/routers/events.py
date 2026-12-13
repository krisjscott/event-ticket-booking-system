from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.event import EventCreateRequest, EventResponse
from app.security import require_admin
from app.services.events import create_event, list_all_events_for_admin, list_upcoming_events

router = APIRouter(prefix="/api/events", tags=["events"])


@router.get("", response_model=list[EventResponse])
def list_upcoming_events_endpoint(session: Session = Depends(get_db)) -> list[EventResponse]:
    events = list_upcoming_events(session=session)
    return [EventResponse.model_validate(item) for item in events]


@router.get("/admin", response_model=list[EventResponse])
def list_admin_events_endpoint(
    session: Session = Depends(get_db),
    _admin_user: User = Depends(require_admin),
) -> list[EventResponse]:
    events = list_all_events_for_admin(session=session)
    return [EventResponse.model_validate(item) for item in events]


@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event_endpoint(
    request_data: EventCreateRequest,
    session: Session = Depends(get_db),
    _admin_user: User = Depends(require_admin),
) -> EventResponse:
    created_event = create_event(session=session, request_data=request_data)
    return EventResponse.model_validate(created_event)
