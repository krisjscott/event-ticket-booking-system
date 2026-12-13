from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.errors import ConflictError
from app.models.event import Event
from app.schemas.event import EventCreateRequest


def ensure_unique_event_code(session: Session, event_code: str, exclude_event_id: int | None = None) -> None:
    query = select(Event).where(Event.code == event_code)
    if exclude_event_id is not None:
        query = query.where(Event.id != exclude_event_id)
    existing_event = session.scalar(query)
    if existing_event is not None:
        raise ConflictError(
            code="DUPLICATE_EVENT_CODE",
            message=f"An event with code {event_code} already exists.",
        )


def create_event(session: Session, request_data: EventCreateRequest) -> Event:
    ensure_unique_event_code(session=session, event_code=request_data.code)

    new_event = Event(
        code=request_data.code,
        name=request_data.name,
        venue=request_data.venue,
        category=request_data.category.value,
        starts_at=request_data.date_time,
        ticket_price=request_data.ticket_price,
        seats_available=request_data.seats_available,
        seats_total=request_data.seats_available,
    )
    session.add(new_event)
    try:
        session.commit()
    except IntegrityError as error:
        session.rollback()
        raise ConflictError(
            code="DUPLICATE_EVENT_CODE",
            message=f"An event with code {request_data.code} already exists.",
        ) from error

    session.refresh(new_event)
    return new_event


def list_upcoming_events(session: Session) -> list[Event]:
    now = datetime.now(timezone.utc)
    query = select(Event).where(Event.starts_at > now).order_by(Event.starts_at.asc(), Event.id.asc())
    return list(session.scalars(query).all())


def list_all_events_for_admin(session: Session) -> list[Event]:
    query = select(Event).order_by(Event.starts_at.desc(), Event.id.desc())
    return list(session.scalars(query).all())
