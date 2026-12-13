from datetime import datetime, timedelta, timezone
from decimal import Decimal
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session


def future_iso(days_ahead: int = 7) -> str:
    future_time = datetime.now(timezone.utc) + timedelta(days=days_ahead)
    return future_time.isoformat()


def test_admin_can_create_event_with_normalized_code_and_decimal_price(
    client: TestClient,
    db_session: Session,
    admin_headers: dict[str, str],
) -> None:
    from app.models.event import Event

    response = client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "code": "  evt-101  ",
            "name": "Arijit Singh Live Arena Tour",
            "venue": "DY Patil Stadium, Mumbai",
            "category": "concert",
            "dateTime": future_iso(10),
            "ticketPrice": 1499.50,
            "seatsAvailable": 250,
        },
    )

    assert response.status_code == 201
    body = response.json()
    assert body["code"] == "EVT-101"
    assert body["name"] == "Arijit Singh Live Arena Tour"
    assert body["venue"] == "DY Patil Stadium, Mumbai"
    assert body["category"] == "concert"
    assert body["ticketPrice"] == 1499.5
    assert body["seatsAvailable"] == 250
    assert body["seatsTotal"] == 250

    saved_event = db_session.scalar(select(Event).where(Event.code == "EVT-101"))
    assert saved_event is not None
    assert isinstance(saved_event.ticket_price, Decimal)
    assert saved_event.ticket_price == Decimal("1499.50")


def test_create_event_rejects_duplicate_code_case_insensitively(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    payload = {
        "code": "CONF-2027",
        "name": "PyCon India Summit",
        "venue": "NIMHANS Convention Centre, Bengaluru",
        "category": "conference",
        "dateTime": future_iso(14),
        "ticketPrice": 2500,
        "seatsAvailable": 300,
    }
    first_response = client.post("/api/events", headers=admin_headers, json=payload)
    assert first_response.status_code == 201

    duplicate_payload = {
        **payload,
        "code": " conf-2027 ",
        "name": "Another Tech Conference",
    }
    duplicate_response = client.post("/api/events", headers=admin_headers, json=duplicate_payload)

    assert duplicate_response.status_code == 409
    assert duplicate_response.json()["error"]["code"] == "DUPLICATE_EVENT_CODE"


def test_create_event_requires_admin_role(
    client: TestClient,
    user_headers: dict[str, str],
) -> None:
    payload = {
        "code": "SPT-500",
        "name": "IPL Finals Watch Party",
        "venue": "Wankhede Stadium, Mumbai",
        "category": "sports",
        "dateTime": future_iso(5),
        "ticketPrice": 999,
        "seatsAvailable": 100,
    }

    unauthenticated_response = client.post("/api/events", json=payload)
    assert unauthenticated_response.status_code == 401

    regular_user_response = client.post("/api/events", headers=user_headers, json=payload)
    assert regular_user_response.status_code == 403


def test_create_event_rejects_fractional_seats_and_negative_price(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    fractional_seats_response = client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "code": "THT-10",
            "name": "Hamlet Stage Play",
            "venue": "Prithvi Theatre, Mumbai",
            "category": "theatre",
            "dateTime": future_iso(6),
            "ticketPrice": 750,
            "seatsAvailable": 12.5,
        },
    )
    assert fractional_seats_response.status_code == 400

    negative_price_response = client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "code": "THT-11",
            "name": "Hamlet Stage Play",
            "venue": "Prithvi Theatre, Mumbai",
            "category": "theatre",
            "dateTime": future_iso(6),
            "ticketPrice": -100,
            "seatsAvailable": 50,
        },
    )
    assert negative_price_response.status_code == 400


def test_public_list_events_returns_only_upcoming_events_sorted_soonest_first(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    past_time = (datetime.now(timezone.utc) - timedelta(days=2)).isoformat()
    later_future_time = future_iso(20)
    sooner_future_time = future_iso(3)

    client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "code": "PAST-01",
            "name": "Last Week Music Night",
            "venue": "NCPA, Mumbai",
            "category": "concert",
            "dateTime": past_time,
            "ticketPrice": 800,
            "seatsAvailable": 40,
        },
    )
    client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "code": "FUT-LATER",
            "name": "Next Month Tech Expo",
            "venue": "BIEC, Bengaluru",
            "category": "conference",
            "dateTime": later_future_time,
            "ticketPrice": 1200,
            "seatsAvailable": 150,
        },
    )
    client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "code": "FUT-SOON",
            "name": "This Weekend Standup Special",
            "venue": "Habitat, Mumbai",
            "category": "comedy",
            "dateTime": sooner_future_time,
            "ticketPrice": 599,
            "seatsAvailable": 80,
        },
    )

    public_response = client.get("/api/events")

    assert public_response.status_code == 200
    returned_codes = [item["code"] for item in public_response.json()]
    assert returned_codes == ["FUT-SOON", "FUT-LATER"]


def test_admin_list_events_returns_both_past_and_upcoming_events(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    past_time = (datetime.now(timezone.utc) - timedelta(days=5)).isoformat()
    upcoming_time = future_iso(8)

    client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "code": "OLD-EVT",
            "name": "Archived Theatre Night",
            "venue": "Ranga Shankara, Bengaluru",
            "category": "theatre",
            "dateTime": past_time,
            "ticketPrice": 450,
            "seatsAvailable": 20,
        },
    )
    client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "code": "NEW-EVT",
            "name": "Upcoming Rock Fest",
            "venue": "Palace Grounds, Bengaluru",
            "category": "concert",
            "dateTime": upcoming_time,
            "ticketPrice": 1800,
            "seatsAvailable": 500,
        },
    )

    assert client.get("/api/events/admin").status_code == 401
    assert client.get("/api/events/admin", headers=user_headers).status_code == 403

    admin_response = client.get("/api/events/admin", headers=admin_headers)
    assert admin_response.status_code == 200
    returned_codes = [item["code"] for item in admin_response.json()]
    assert returned_codes == ["NEW-EVT", "OLD-EVT"]


def test_admin_can_update_event_and_duplicate_code_on_update_is_rejected(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    first_event = client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "code": "UPD-100",
            "name": "Original Jazz Night",
            "venue": "Blue Frog, Mumbai",
            "category": "concert",
            "dateTime": future_iso(9),
            "ticketPrice": 950,
            "seatsAvailable": 60,
        },
    ).json()

    client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "code": "UPD-200",
            "name": "Second Jazz Night",
            "venue": "Piano Man, Delhi",
            "category": "concert",
            "dateTime": future_iso(11),
            "ticketPrice": 1100,
            "seatsAvailable": 75,
        },
    )

    forbidden_update = client.put(
        f"/api/events/{first_event['id']}",
        headers=user_headers,
        json={"name": "Unauthorized Rename"},
    )
    assert forbidden_update.status_code == 403

    same_code_update = client.put(
        f"/api/events/{first_event['id']}",
        headers=admin_headers,
        json={
            "code": " upd-100 ",
            "name": "Updated Midnight Jazz Night",
            "ticketPrice": 1250.75,
        },
    )
    assert same_code_update.status_code == 200
    assert same_code_update.json()["name"] == "Updated Midnight Jazz Night"
    assert same_code_update.json()["ticketPrice"] == 1250.75

    colliding_code_update = client.put(
        f"/api/events/{first_event['id']}",
        headers=admin_headers,
        json={"code": "upd-200"},
    )
    assert colliding_code_update.status_code == 409
    assert colliding_code_update.json()["error"]["code"] == "DUPLICATE_EVENT_CODE"

    unknown_update = client.put(
        "/api/events/99999",
        headers=admin_headers,
        json={"name": "Missing Event"},
    )
    assert unknown_update.status_code == 404


def test_admin_can_add_seats_and_invalid_seat_counts_are_rejected(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    created_event = client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "code": "SEAT-10",
            "name": "Indie Film Screening",
            "venue": "PVR Director's Cut, Delhi",
            "category": "theatre",
            "dateTime": future_iso(4),
            "ticketPrice": 400,
            "seatsAvailable": 30,
        },
    ).json()

    event_id = created_event["id"]

    assert client.post(f"/api/events/{event_id}/add-seats", json={"seats": 20}).status_code == 401
    assert client.post(f"/api/events/{event_id}/add-seats", headers=user_headers, json={"seats": 20}).status_code == 403

    for bad_seats in [0, -10, 2.5, "20"]:
        bad_response = client.post(
            f"/api/events/{event_id}/add-seats",
            headers=admin_headers,
            json={"seats": bad_seats},
        )
        assert bad_response.status_code == 400

    valid_response = client.post(
        f"/api/events/{event_id}/add-seats",
        headers=admin_headers,
        json={"seats": 50},
    )
    assert valid_response.status_code == 200
    assert valid_response.json()["seatsAvailable"] == 80
    assert valid_response.json()["seatsTotal"] == 80


def test_admin_can_delete_unbooked_event(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    created_event = client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "code": "DEL-10",
            "name": "Temporary Workshop",
            "venue": "WeWork Galaxy, Bengaluru",
            "category": "workshop",
            "dateTime": future_iso(6),
            "ticketPrice": 300,
            "seatsAvailable": 25,
        },
    ).json()

    event_id = created_event["id"]

    assert client.delete(f"/api/events/{event_id}", headers=user_headers).status_code == 403

    delete_response = client.delete(f"/api/events/{event_id}", headers=admin_headers)
    assert delete_response.status_code == 204

    second_delete_response = client.delete(f"/api/events/{event_id}", headers=admin_headers)
    assert second_delete_response.status_code == 404


def test_event_and_seat_endpoints_reject_numeric_overflow_values(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    huge_price_response = client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "code": "OVF-01",
            "name": "Overflow Price Show",
            "venue": "Main Arena",
            "category": "concert",
            "dateTime": future_iso(5),
            "ticketPrice": 1e35,
            "seatsAvailable": 100,
        },
    )
    assert huge_price_response.status_code == 400

    huge_seats_response = client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "code": "OVF-02",
            "name": "Overflow Seats Show",
            "venue": "Main Arena",
            "category": "concert",
            "dateTime": future_iso(5),
            "ticketPrice": 500,
            "seatsAvailable": 10**25,
        },
    )
    assert huge_seats_response.status_code == 400

    valid_event = client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "code": "OVF-03",
            "name": "Bounded Capacity Show",
            "venue": "Main Arena",
            "category": "concert",
            "dateTime": future_iso(5),
            "ticketPrice": 500,
            "seatsAvailable": 999_990,
        },
    ).json()

    cumulative_overflow_response = client.post(
        f"/api/events/{valid_event['id']}/add-seats",
        headers=admin_headers,
        json={"seats": 50},
    )
    assert cumulative_overflow_response.status_code == 400
    assert cumulative_overflow_response.json()["error"]["code"] == "SEAT_CAPACITY_EXCEEDED"
