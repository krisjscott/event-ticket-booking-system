from datetime import datetime, timedelta, timezone
from fastapi.testclient import TestClient


def create_bookable_event(
    client: TestClient,
    admin_headers: dict[str, str],
    code: str = "CNL-100",
    seats_available: int = 10,
) -> dict:
    future_time = (datetime.now(timezone.utc) + timedelta(days=5)).isoformat()
    response = client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "code": code,
            "name": "Acoustic Unplugged Evening",
            "venue": "Prithvi Cafe, Mumbai",
            "category": "concert",
            "dateTime": future_time,
            "ticketPrice": 650.00,
            "seatsAvailable": seats_available,
        },
    )
    assert response.status_code == 201
    return response.json()


def test_owner_can_cancel_booking_and_seats_are_returned(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    event = create_bookable_event(client, admin_headers, code="CNL-01", seats_available=10)
    booking = client.post(
        f"/api/events/{event['id']}/book",
        headers=user_headers,
        json={"tickets": 3},
    ).json()
    assert booking["event"]["seatsAvailable"] == 7

    cancel_response = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=user_headers,
    )

    assert cancel_response.status_code == 200
    cancelled_body = cancel_response.json()
    assert cancelled_body["status"] == "CANCELLED"
    assert cancelled_body["cancelledAt"] is not None
    assert cancelled_body["event"]["seatsAvailable"] == 10


def test_cancelling_booking_twice_returns_409_without_double_crediting_seats(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    event = create_bookable_event(client, admin_headers, code="CNL-02", seats_available=10)
    booking = client.post(
        f"/api/events/{event['id']}/book",
        headers=user_headers,
        json={"tickets": 4},
    ).json()

    first_cancel = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)
    assert first_cancel.status_code == 200

    second_cancel = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)
    assert second_cancel.status_code == 409
    assert second_cancel.json()["error"]["code"] == "BOOKING_ALREADY_CANCELLED"

    events_list = client.get("/api/events").json()
    matching_event = next(item for item in events_list if item["id"] == event["id"])
    assert matching_event["seatsAvailable"] == 10


def test_non_owner_unauthenticated_and_unknown_booking_cancel_errors(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
    second_user_headers: dict[str, str],
) -> None:
    event = create_bookable_event(client, admin_headers, code="CNL-03", seats_available=10)
    booking = client.post(
        f"/api/events/{event['id']}/book",
        headers=user_headers,
        json={"tickets": 2},
    ).json()

    assert client.post(f"/api/bookings/{booking['id']}/cancel").status_code == 401
    assert client.post(f"/api/bookings/{booking['id']}/cancel", headers=second_user_headers).status_code == 403
    assert client.post("/api/bookings/99999/cancel", headers=user_headers).status_code == 404


def test_cannot_cancel_booking_after_event_has_started(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    event = create_bookable_event(client, admin_headers, code="CNL-04", seats_available=10)
    booking = client.post(
        f"/api/events/{event['id']}/book",
        headers=user_headers,
        json={"tickets": 2},
    ).json()

    past_time = (datetime.now(timezone.utc) - timedelta(hours=2)).isoformat()
    move_to_past = client.put(
        f"/api/events/{event['id']}",
        headers=admin_headers,
        json={"dateTime": past_time},
    )
    assert move_to_past.status_code == 200

    cancel_response = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=user_headers,
    )
    assert cancel_response.status_code == 400
    assert cancel_response.json()["error"]["code"] == "EVENT_ALREADY_STARTED"

    admin_events = client.get("/api/events/admin", headers=admin_headers).json()
    matching_event = next(item for item in admin_events if item["id"] == event["id"])
    assert matching_event["seatsAvailable"] == 8
