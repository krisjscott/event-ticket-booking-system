from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.booking import BookingResponse
from app.security import get_current_user
from app.services.bookings import cancel_booking, list_bookings_for_user

router = APIRouter(prefix="/api/bookings", tags=["bookings"])


@router.get("/me", response_model=list[BookingResponse])
def my_bookings_endpoint(
    session: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[BookingResponse]:
    bookings = list_bookings_for_user(session=session, user_id=current_user.id)
    return [BookingResponse.model_validate(item) for item in bookings]


@router.post("/{booking_id}/cancel", response_model=BookingResponse)
def cancel_booking_endpoint(
    booking_id: int,
    session: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BookingResponse:
    cancelled_booking = cancel_booking(
        session=session,
        current_user=current_user,
        booking_id=booking_id,
    )
    return BookingResponse.model_validate(cancelled_booking)
