from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.booking import BookTicketsRequest, BookingResponse
from app.schemas.event import AddSeatsRequest, EventCreateRequest, EventResponse, EventUpdateRequest
from app.security import get_current_user, require_admin
from app.services.bookings import book_tickets
from app.services.events import (
    EventSearchFilters,
    add_seats_to_event,
    create_event,
    delete_event,
    list_all_events_for_admin,
    list_upcoming_events,
    search_upcoming_events,
    update_event,
)

router = APIRouter(prefix="/api/events", tags=["events"])


@router.get("", response_model=list[EventResponse])
def list_upcoming_events_endpoint(session: Session = Depends(get_db)) -> list[EventResponse]:
    events = list_upcoming_events(session=session)
    return [EventResponse.model_validate(item) for item in events]


@router.get("/search", response_model=list[EventResponse])
def search_events_endpoint(
    name: str | None = Query(default=None),
    venue: str | None = Query(default=None),
    category: str | None = Query(default=None),
    from_date: str | None = Query(default=None, alias="from"),
    to_date: str | None = Query(default=None, alias="to"),
    min_price: str | None = Query(default=None, alias="minPrice"),
    max_price: str | None = Query(default=None, alias="maxPrice"),
    session: Session = Depends(get_db),
) -> list[EventResponse]:
    filters = EventSearchFilters(
        name=name,
        venue=venue,
        category=category,
        from_text=from_date,
        to_text=to_date,
        min_price_text=min_price,
        max_price_text=max_price,
    )
    events = search_upcoming_events(session=session, filters=filters)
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


@router.put("/{event_id}", response_model=EventResponse)
def update_event_endpoint(
    event_id: int,
    request_data: EventUpdateRequest,
    session: Session = Depends(get_db),
    _admin_user: User = Depends(require_admin),
) -> EventResponse:
    updated_event = update_event(session=session, event_id=event_id, request_data=request_data)
    return EventResponse.model_validate(updated_event)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event_endpoint(
    event_id: int,
    session: Session = Depends(get_db),
    _admin_user: User = Depends(require_admin),
) -> Response:
    delete_event(session=session, event_id=event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{event_id}/add-seats", response_model=EventResponse)
def add_seats_endpoint(
    event_id: int,
    request_data: AddSeatsRequest,
    session: Session = Depends(get_db),
    _admin_user: User = Depends(require_admin),
) -> EventResponse:
    updated_event = add_seats_to_event(session=session, event_id=event_id, request_data=request_data)
    return EventResponse.model_validate(updated_event)


@router.post("/{event_id}/book", response_model=BookingResponse, status_code=status.HTTP_201_CREATED)
def book_tickets_endpoint(
    event_id: int,
    request_data: BookTicketsRequest,
    session: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BookingResponse:
    created_booking = book_tickets(
        session=session,
        current_user=current_user,
        event_id=event_id,
        request_data=request_data,
    )
    return BookingResponse.model_validate(created_booking)
