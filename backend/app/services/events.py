from dataclasses import dataclass
from datetime import datetime, time, timezone
from decimal import Decimal, InvalidOperation
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.errors import BadRequestError, ConflictError
from app.models.event import Event, ensure_utc
from app.schemas.event import EventCreateRequest


@dataclass
class EventSearchFilters:
    name: str | None = None
    venue: str | None = None
    category: str | None = None
    from_text: str | None = None
    to_text: str | None = None
    min_price_text: str | None = None
    max_price_text: str | None = None


def parse_search_datetime(raw_value: str, parameter_name: str, is_end_bound: bool = False) -> datetime:
    clean_text = raw_value.strip()
    try:
        if len(clean_text) == 10 and "T" not in clean_text and " " not in clean_text:
            parsed_date = datetime.fromisoformat(clean_text).date()
            boundary_time = time.max if is_end_bound else time.min
            return datetime.combine(parsed_date, boundary_time, tzinfo=timezone.utc)

        normalized_iso = clean_text[:-1] + "+00:00" if clean_text.endswith("Z") else clean_text
        parsed_datetime = datetime.fromisoformat(normalized_iso)
        return ensure_utc(parsed_datetime)
    except ValueError as error:
        raise BadRequestError(
            code="INVALID_DATE_FILTER",
            message=f"Invalid date value for '{parameter_name}'. Use ISO-8601 format.",
        ) from error


def parse_search_price(raw_value: str, parameter_name: str) -> Decimal:
    clean_text = raw_value.strip()
    try:
        amount = Decimal(clean_text)
    except InvalidOperation as error:
        raise BadRequestError(
            code="INVALID_PRICE_FILTER",
            message=f"Invalid decimal price for '{parameter_name}'.",
        ) from error

    if not amount.is_finite() or amount < Decimal("0.00"):
        raise BadRequestError(
            code="INVALID_PRICE_FILTER",
            message=f"Price filter '{parameter_name}' must be zero or greater.",
        )
    return amount.quantize(Decimal("0.01"))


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


def search_upcoming_events(session: Session, filters: EventSearchFilters) -> list[Event]:
    now = datetime.now(timezone.utc)
    query = select(Event).where(Event.starts_at > now)

    if filters.name and filters.name.strip():
        query = query.where(Event.name.ilike(f"%{filters.name.strip()}%"))

    if filters.venue and filters.venue.strip():
        query = query.where(Event.venue.ilike(f"%{filters.venue.strip()}%"))

    if filters.category and filters.category.strip():
        query = query.where(Event.category == filters.category.strip().lower())

    from_datetime = (
        parse_search_datetime(filters.from_text, "from", is_end_bound=False)
        if filters.from_text and filters.from_text.strip()
        else None
    )
    to_datetime = (
        parse_search_datetime(filters.to_text, "to", is_end_bound=True)
        if filters.to_text and filters.to_text.strip()
        else None
    )
    if from_datetime is not None and to_datetime is not None and from_datetime > to_datetime:
        raise BadRequestError(
            code="INVALID_DATE_RANGE",
            message="The 'from' date cannot be after the 'to' date.",
        )
    if from_datetime is not None:
        query = query.where(Event.starts_at >= from_datetime)
    if to_datetime is not None:
        query = query.where(Event.starts_at <= to_datetime)

    min_price = (
        parse_search_price(filters.min_price_text, "minPrice")
        if filters.min_price_text and filters.min_price_text.strip()
        else None
    )
    max_price = (
        parse_search_price(filters.max_price_text, "maxPrice")
        if filters.max_price_text and filters.max_price_text.strip()
        else None
    )
    if min_price is not None and max_price is not None and min_price > max_price:
        raise BadRequestError(
            code="INVALID_PRICE_RANGE",
            message="The 'minPrice' cannot be greater than 'maxPrice'.",
        )
    if min_price is not None:
        query = query.where(Event.ticket_price >= min_price)
    if max_price is not None:
        query = query.where(Event.ticket_price <= max_price)

    query = query.order_by(Event.starts_at.asc(), Event.id.asc())
    return list(session.scalars(query).all())
