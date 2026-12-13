from datetime import datetime
from decimal import Decimal, InvalidOperation
from typing import Any
from pydantic import BaseModel, ConfigDict, Field, StrictInt, field_serializer, field_validator

from app.models.event import EventCategory, ensure_utc

MAX_TICKET_PRICE = Decimal("99999999.99")
MAX_SEAT_CAPACITY = 1_000_000


def normalize_non_empty_text(raw_text: str, field_label: str) -> str:
    clean_text = raw_text.strip()
    if not clean_text:
        raise ValueError(f"{field_label} cannot be blank.")
    return clean_text


def parse_decimal_price(raw_price: Any) -> Decimal:
    if isinstance(raw_price, bool):
        raise ValueError("Price must be a valid number.")
    try:
        decimal_value = Decimal(str(raw_price))
    except (InvalidOperation, ValueError, TypeError) as error:
        raise ValueError("Price must be a valid decimal number.") from error

    if not decimal_value.is_finite():
        raise ValueError("Price must be a finite number.")
    if decimal_value < Decimal("0.00"):
        raise ValueError("Price cannot be negative.")
    if decimal_value > MAX_TICKET_PRICE:
        raise ValueError(f"Price cannot exceed {MAX_TICKET_PRICE}.")

    try:
        quantized_value = decimal_value.quantize(Decimal("0.01"))
    except InvalidOperation as error:
        raise ValueError("Price exceeds supported decimal precision.") from error

    if quantized_value != decimal_value and abs(quantized_value - decimal_value) >= Decimal("0.001"):
        raise ValueError("Price can have at most 2 decimal places.")
    return quantized_value


class EventCreateRequest(BaseModel):
    code: str = Field(min_length=1, max_length=32)
    name: str = Field(min_length=1, max_length=200)
    venue: str = Field(min_length=1, max_length=200)
    category: EventCategory
    date_time: datetime = Field(alias="dateTime")
    ticket_price: Decimal = Field(alias="ticketPrice")
    seats_available: StrictInt = Field(alias="seatsAvailable", ge=0, le=MAX_SEAT_CAPACITY)

    model_config = ConfigDict(populate_by_name=True)

    @field_validator("code")
    @classmethod
    def clean_code(cls, raw_code: str) -> str:
        clean_value = normalize_non_empty_text(raw_code, "Event code").upper()
        if len(clean_value) > 32:
            raise ValueError("Event code must be at most 32 characters.")
        return clean_value

    @field_validator("name")
    @classmethod
    def clean_name(cls, raw_name: str) -> str:
        return normalize_non_empty_text(raw_name, "Event name")

    @field_validator("venue")
    @classmethod
    def clean_venue(cls, raw_venue: str) -> str:
        return normalize_non_empty_text(raw_venue, "Venue")

    @field_validator("category", mode="before")
    @classmethod
    def lowercase_category(cls, raw_category: Any) -> Any:
        if isinstance(raw_category, str):
            return raw_category.strip().lower()
        return raw_category

    @field_validator("date_time")
    @classmethod
    def normalize_date_time(cls, raw_date_time: datetime) -> datetime:
        return ensure_utc(raw_date_time)

    @field_validator("ticket_price", mode="before")
    @classmethod
    def validate_ticket_price(cls, raw_price: Any) -> Decimal:
        return parse_decimal_price(raw_price)


class EventResponse(BaseModel):
    id: int
    code: str
    name: str
    venue: str
    category: str
    date_time: datetime = Field(validation_alias="starts_at", serialization_alias="dateTime")
    ticket_price: Decimal = Field(validation_alias="ticket_price", serialization_alias="ticketPrice")
    seats_available: int = Field(validation_alias="seats_available", serialization_alias="seatsAvailable")
    seats_total: int = Field(validation_alias="seats_total", serialization_alias="seatsTotal")

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    @field_serializer("date_time")
    def serialize_date_time(self, value: datetime) -> str:
        return ensure_utc(value).isoformat()

    @field_serializer("ticket_price")
    def serialize_ticket_price(self, value: Decimal) -> float:
        return float(Decimal(value).quantize(Decimal("0.01")))


class EventUpdateRequest(BaseModel):
    code: str | None = Field(default=None, min_length=1, max_length=32)
    name: str | None = Field(default=None, min_length=1, max_length=200)
    venue: str | None = Field(default=None, min_length=1, max_length=200)
    category: EventCategory | None = None
    date_time: datetime | None = Field(default=None, alias="dateTime")
    ticket_price: Decimal | None = Field(default=None, alias="ticketPrice")
    seats_available: StrictInt | None = Field(
        default=None,
        alias="seatsAvailable",
        ge=0,
        le=MAX_SEAT_CAPACITY,
    )

    model_config = ConfigDict(populate_by_name=True)

    @field_validator("code")
    @classmethod
    def clean_optional_code(cls, raw_code: str | None) -> str | None:
        if raw_code is None:
            return None
        clean_value = normalize_non_empty_text(raw_code, "Event code").upper()
        if len(clean_value) > 32:
            raise ValueError("Event code must be at most 32 characters.")
        return clean_value

    @field_validator("name")
    @classmethod
    def clean_optional_name(cls, raw_name: str | None) -> str | None:
        if raw_name is None:
            return None
        return normalize_non_empty_text(raw_name, "Event name")

    @field_validator("venue")
    @classmethod
    def clean_optional_venue(cls, raw_venue: str | None) -> str | None:
        if raw_venue is None:
            return None
        return normalize_non_empty_text(raw_venue, "Venue")

    @field_validator("category", mode="before")
    @classmethod
    def lowercase_optional_category(cls, raw_category: Any) -> Any:
        if isinstance(raw_category, str):
            return raw_category.strip().lower()
        return raw_category

    @field_validator("date_time")
    @classmethod
    def normalize_optional_date_time(cls, raw_date_time: datetime | None) -> datetime | None:
        if raw_date_time is None:
            return None
        return ensure_utc(raw_date_time)

    @field_validator("ticket_price", mode="before")
    @classmethod
    def validate_optional_ticket_price(cls, raw_price: Any) -> Decimal | None:
        if raw_price is None:
            return None
        return parse_decimal_price(raw_price)


class AddSeatsRequest(BaseModel):
    seats: StrictInt = Field(ge=1, le=MAX_SEAT_CAPACITY)
