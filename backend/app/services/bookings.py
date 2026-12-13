from datetime import datetime, timezone
from decimal import Decimal
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.errors import BadRequestError, ConflictError, ForbiddenError, NotFoundError
from app.models.booking import Booking, BookingStatus
from app.models.event import Event, ensure_utc
from app.models.user import User
from app.schemas.booking import BookTicketsRequest
from app.services.events import get_event_or_404


def book_tickets(
    session: Session,
    current_user: User,
    event_id: int,
    request_data: BookTicketsRequest,
) -> Booking:
    event = get_event_or_404(session=session, event_id=event_id)
    now = datetime.now(timezone.utc)

    if ensure_utc(event.starts_at) <= now:
        raise BadRequestError(
            code="EVENT_ALREADY_STARTED",
            message="This event has already started and can no longer be booked.",
        )

    unit_price = Decimal(event.ticket_price).quantize(Decimal("0.01"))
    ticket_count = request_data.tickets

    seat_update = (
        update(Event)
        .where(Event.id == event_id, Event.seats_available >= ticket_count)
        .values(
            seats_available=Event.seats_available - ticket_count,
            updated_at=now,
        )
    )
    update_result = session.execute(seat_update)
    if update_result.rowcount == 0:
        session.rollback()
        refreshed_event = get_event_or_404(session=session, event_id=event_id)
        session.refresh(refreshed_event)
        raise BadRequestError(
            code="INSUFFICIENT_SEATS",
            message=(
                f"Requested {ticket_count} tickets, "
                f"but only {refreshed_event.seats_available} seats are available."
            ),
        )

    total_price = (unit_price * Decimal(ticket_count)).quantize(Decimal("0.01"))
    new_booking = Booking(
        user_id=current_user.id,
        event_id=event_id,
        tickets=ticket_count,
        total_price=total_price,
        status=BookingStatus.CONFIRMED.value,
        booked_at=now,
    )
    session.add(new_booking)
    session.commit()
    session.expire(event)
    session.refresh(new_booking)
    return new_booking


def list_bookings_for_user(session: Session, user_id: int) -> list[Booking]:
    query = (
        select(Booking)
        .where(Booking.user_id == user_id)
        .order_by(Booking.booked_at.desc(), Booking.id.desc())
    )
    return list(session.scalars(query).all())


def cancel_booking(session: Session, current_user: User, booking_id: int) -> Booking:
    booking = session.get(Booking, booking_id)
    if booking is None:
        raise NotFoundError(
            code="BOOKING_NOT_FOUND",
            message=f"Booking with id {booking_id} was not found.",
        )

    if booking.user_id != current_user.id:
        raise ForbiddenError(
            code="NOT_BOOKING_OWNER",
            message="You can only cancel your own bookings.",
        )

    now = datetime.now(timezone.utc)
    if ensure_utc(booking.event.starts_at) <= now:
        raise BadRequestError(
            code="EVENT_ALREADY_STARTED",
            message="Cannot cancel a booking after the event has started.",
        )

    cancel_statement = (
        update(Booking)
        .where(Booking.id == booking_id, Booking.status == BookingStatus.CONFIRMED.value)
        .values(status=BookingStatus.CANCELLED.value, cancelled_at=now)
    )
    cancel_result = session.execute(cancel_statement)
    if cancel_result.rowcount == 0:
        session.rollback()
        raise ConflictError(
            code="BOOKING_ALREADY_CANCELLED",
            message="This booking has already been cancelled.",
        )

    refund_seats_statement = (
        update(Event)
        .where(Event.id == booking.event_id)
        .values(
            seats_available=Event.seats_available + booking.tickets,
            updated_at=now,
        )
    )
    session.execute(refund_seats_statement)
    session.commit()
    session.expire_all()

    updated_booking = session.get(Booking, booking_id)
    if updated_booking is None:
        raise NotFoundError(
            code="BOOKING_NOT_FOUND",
            message=f"Booking with id {booking_id} was not found.",
        )
    return updated_booking
