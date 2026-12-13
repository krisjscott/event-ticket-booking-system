from datetime import datetime, timedelta, timezone
from decimal import Decimal
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.booking import Booking, BookingStatus
from app.models.event import Event, EventCategory
from app.models.user import User, UserRole
from app.security import hash_password


def ensure_user(session: Session, name: str, email: str, password: str, role: str) -> User:
    existing_user = session.scalar(select(User).where(User.email == email))
    if existing_user is not None:
        return existing_user

    user = User(
        name=name,
        email=email,
        password_hash=hash_password(password),
        role=role,
    )
    session.add(user)
    session.flush()
    return user


def build_future_utc(base_date: datetime, days_offset: int, utc_hour: int, utc_minute: int = 0) -> datetime:
    target = base_date + timedelta(days=days_offset)
    return target.replace(hour=utc_hour, minute=utc_minute, second=0, microsecond=0)


def seed_database(session: Session) -> None:
    ensure_user(
        session=session,
        name="Platform Admin",
        email="admin@eventhub.dev",
        password="Admin@1234",
        role=UserRole.ADMIN.value,
    )
    demo_user = ensure_user(
        session=session,
        name="Alex Mehta",
        email="alex@example.com",
        password="User@1234",
        role=UserRole.USER.value,
    )

    today_utc = datetime.now(timezone.utc)
    seed_events = [
        {
            "code": "CON-101",
            "name": "AR Rahman Symphony Live",
            "venue": "Jio World Garden, Mumbai",
            "category": EventCategory.CONCERT.value,
            "starts_at": build_future_utc(today_utc, 4, 14, 0),
            "ticket_price": Decimal("2499.00"),
            "seats_available": 140,
            "seats_total": 200,
        },
        {
            "code": "CNF-201",
            "name": "India Cloud & Python Craft Summit",
            "venue": "NIMHANS Convention Centre, Bengaluru",
            "category": EventCategory.CONFERENCE.value,
            "starts_at": build_future_utc(today_utc, 7, 4, 0),
            "ticket_price": Decimal("1499.50"),
            "seats_available": 85,
            "seats_total": 150,
        },
        {
            "code": "SPT-301",
            "name": "Mumbai T20 Night Derby",
            "venue": "Wankhede Stadium, Mumbai",
            "category": EventCategory.SPORTS.value,
            "starts_at": build_future_utc(today_utc, 10, 14, 0),
            "ticket_price": Decimal("1250.00"),
            "seats_available": 320,
            "seats_total": 500,
        },
        {
            "code": "THT-401",
            "name": "Mughal-e-Azam Broadway Musical",
            "venue": "NCPA Jamshed Bhabha Theatre, Mumbai",
            "category": EventCategory.THEATRE.value,
            "starts_at": build_future_utc(today_utc, 12, 13, 30),
            "ticket_price": Decimal("1800.00"),
            "seats_available": 0,
            "seats_total": 120,
        },
        {
            "code": "CMD-501",
            "name": "Zakir Khan Late Night Special",
            "venue": "Siri Fort Auditorium, New Delhi",
            "category": EventCategory.COMEDY.value,
            "starts_at": build_future_utc(today_utc, 15, 15, 0),
            "ticket_price": Decimal("899.00"),
            "seats_available": 42,
            "seats_total": 100,
        },
        {
            "code": "WKS-601",
            "name": "Test-Driven Architecture Workshop",
            "venue": "T-Hub Phase 2, Hyderabad",
            "category": EventCategory.WORKSHOP.value,
            "starts_at": build_future_utc(today_utc, 18, 5, 0),
            "ticket_price": Decimal("650.00"),
            "seats_available": 24,
            "seats_total": 30,
        },
        {
            "code": "CON-102",
            "name": "Prateek Kuhad Silhouettes Tour",
            "venue": "Phoenix Marketcity Arena, Pune",
            "category": EventCategory.CONCERT.value,
            "starts_at": build_future_utc(today_utc, 22, 14, 0),
            "ticket_price": Decimal("1599.00"),
            "seats_available": 96,
            "seats_total": 180,
        },
        {
            "code": "SPT-302",
            "name": "Bengaluru Open Badminton Finals",
            "venue": "Kanteerava Indoor Stadium, Bengaluru",
            "category": EventCategory.SPORTS.value,
            "starts_at": build_future_utc(today_utc, 27, 11, 30),
            "ticket_price": Decimal("750.00"),
            "seats_available": 110,
            "seats_total": 160,
        },
        {
            "code": "OLD-001",
            "name": "Autumn Classical Jugalbandi",
            "venue": "Chowdiah Memorial Hall, Bengaluru",
            "category": EventCategory.CONCERT.value,
            "starts_at": build_future_utc(today_utc, -6, 13, 30),
            "ticket_price": Decimal("950.00"),
            "seats_available": 12,
            "seats_total": 120,
        },
        {
            "code": "OLD-002",
            "name": "Open Source Maintainers Meetup",
            "venue": "Indiranagar Social Hall, Bengaluru",
            "category": EventCategory.CONFERENCE.value,
            "starts_at": build_future_utc(today_utc, -14, 5, 30),
            "ticket_price": Decimal("299.00"),
            "seats_available": 0,
            "seats_total": 80,
        },
    ]

    created_events_by_code: dict[str, Event] = {}
    for item in seed_events:
        existing_event = session.scalar(select(Event).where(Event.code == item["code"]))
        if existing_event is None:
            new_event = Event(**item)
            session.add(new_event)
            session.flush()
            created_events_by_code[item["code"]] = new_event
        else:
            created_events_by_code[item["code"]] = existing_event

    featured_event = created_events_by_code["CNF-201"]
    existing_booking = session.scalar(
        select(Booking).where(
            Booking.user_id == demo_user.id,
            Booking.event_id == featured_event.id,
        )
    )
    if existing_booking is None:
        sample_booking = Booking(
            user_id=demo_user.id,
            event_id=featured_event.id,
            tickets=2,
            total_price=(Decimal(featured_event.ticket_price) * Decimal(2)).quantize(Decimal("0.01")),
            status=BookingStatus.CONFIRMED.value,
            booked_at=datetime.now(timezone.utc),
        )
        session.add(sample_booking)

    session.commit()


def main() -> None:
    session = SessionLocal()
    try:
        seed_database(session)
        print("Database seeded successfully.")
    finally:
        session.close()


if __name__ == "__main__":
    main()
