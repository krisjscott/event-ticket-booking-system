from datetime import datetime, timedelta, timezone
from decimal import Decimal
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session


def create_sample_event(
    client: TestClient,
    admin_headers: dict[str, str],
    code: str = "BKG-100",
    days_from_now: int = 7,
    ticket_price: float = 499.50,
    seats_available: int = 10,
) -> dict:
    event_time = (datetime.now(timezone.utc) + timedelta(days=days_from_now)).isoformat()
    response = client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "code": code,
            "name": "Symphony Orchestra Evening",
            "venue": "Shanmukhananda Hall, Mumbai",
            "category": "concert",
            "dateTime": event_time,
            "ticketPrice": ticket_price,
            "seatsAvailable": seats_available,
        },
    )
    assert response.status_code == 201
    return response.json()


def test_booking_decrements_seats_and_snapshots_decimal_total_price(
    client: TestClient,
    db_session: Session,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    from app.models.booking import Booking

    event = create_sample_event(
        client,
        admin_headers,
        code="SNAP-01",
        ticket_price=499.50,
        seats_available=10,
    )

    booking_response = client.post(
        f"/api/events/{event['id']}/book",
        headers=user_headers,
        json={"tickets": 3},
    )

    assert booking_response.status_code == 201
    booking_body = booking_response.json()
    assert booking_body["tickets"] == 3
    assert booking_body["totalPrice"] == 1498.5
    assert booking_body["status"] == "CONFIRMED"
    assert booking_body["cancelledAt"] is None
    assert booking_body["event"]["id"] == event["id"]
    assert booking_body["event"]["seatsAvailable"] == 7

    price_change_response = client.put(
        f"/api/events/{event['id']}",
        headers=admin_headers,
        json={"ticketPrice": 999.00},
    )
    assert price_change_response.status_code == 200

    db_session.expire_all()
    saved_booking = db_session.get(Booking, booking_body["id"])
    assert saved_booking is not None
    assert isinstance(saved_booking.total_price, Decimal)
    assert saved_booking.total_price == Decimal("1498.50")


def test_booking_rejects_invalid_ticket_counts_without_changing_seats(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    event = create_sample_event(client, admin_headers, code="VAL-01", seats_available=5)

    for invalid_count in [0, -3, 2.5, "2", 6]:
        bad_response = client.post(
            f"/api/events/{event['id']}/book",
            headers=user_headers,
            json={"tickets": invalid_count},
        )
        assert bad_response.status_code == 400

    events_after = client.get("/api/events").json()
    matching_event = next(item for item in events_after if item["id"] == event["id"])
    assert matching_event["seatsAvailable"] == 5


def test_booking_rejects_past_event_unauthenticated_user_and_missing_event(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    past_event = create_sample_event(
        client,
        admin_headers,
        code="PAST-BKG",
        days_from_now=-2,
        seats_available=20,
    )

    unauthenticated_response = client.post(
        f"/api/events/{past_event['id']}/book",
        json={"tickets": 1},
    )
    assert unauthenticated_response.status_code == 401

    past_booking_response = client.post(
        f"/api/events/{past_event['id']}/book",
        headers=user_headers,
        json={"tickets": 1},
    )
    assert past_booking_response.status_code == 400
    assert past_booking_response.json()["error"]["code"] == "EVENT_ALREADY_STARTED"

    missing_event_response = client.post(
        "/api/events/99999/book",
        headers=user_headers,
        json={"tickets": 1},
    )
    assert missing_event_response.status_code == 404


def test_deleting_event_with_existing_booking_returns_409(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    event = create_sample_event(client, admin_headers, code="LOCK-01", seats_available=10)

    booking_response = client.post(
        f"/api/events/{event['id']}/book",
        headers=user_headers,
        json={"tickets": 2},
    )
    assert booking_response.status_code == 201

    delete_response = client.delete(f"/api/events/{event['id']}", headers=admin_headers)
    assert delete_response.status_code == 409
    assert delete_response.json()["error"]["code"] == "EVENT_HAS_BOOKINGS"
