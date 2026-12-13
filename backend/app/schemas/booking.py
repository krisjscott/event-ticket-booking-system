from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field, StrictInt, field_serializer

from app.models.event import ensure_utc
from app.schemas.event import EventResponse, MAX_SEAT_CAPACITY


class BookTicketsRequest(BaseModel):
    tickets: StrictInt = Field(ge=1, le=MAX_SEAT_CAPACITY)


class BookingResponse(BaseModel):
    id: int
    tickets: int
    total_price: Decimal = Field(validation_alias="total_price", serialization_alias="totalPrice")
    status: str
    booked_at: datetime = Field(validation_alias="booked_at", serialization_alias="bookedAt")
    cancelled_at: datetime | None = Field(
        default=None,
        validation_alias="cancelled_at",
        serialization_alias="cancelledAt",
    )
    event: EventResponse

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    @field_serializer("total_price")
    def serialize_total_price(self, value: Decimal) -> float:
        return float(Decimal(value).quantize(Decimal("0.01")))

    @field_serializer("booked_at")
    def serialize_booked_at(self, value: datetime) -> str:
        return ensure_utc(value).isoformat()

    @field_serializer("cancelled_at")
    def serialize_cancelled_at(self, value: datetime | None) -> str | None:
        if value is None:
            return None
        return ensure_utc(value).isoformat()
