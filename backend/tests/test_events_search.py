from datetime import datetime, timedelta, timezone
from fastapi.testclient import TestClient


def seed_search_catalogue(client: TestClient, admin_headers: dict[str, str]) -> None:
    now = datetime.now(timezone.utc)
    events_to_create = [
        {
            "code": "MUS-101",
            "name": "Coldplay Music of the Spheres",
            "venue": "Narendra Modi Stadium, Ahmedabad",
            "category": "concert",
            "dateTime": (now + timedelta(days=5)).isoformat(),
            "ticketPrice": 3500.00,
            "seatsAvailable": 200,
        },
        {
            "code": "CNF-202",
            "name": "FastAPI & Cloud Native Summit",
            "venue": "HICC Novotel, Hyderabad",
            "category": "conference",
            "dateTime": (now + timedelta(days=12)).isoformat(),
            "ticketPrice": 1200.00,
            "seatsAvailable": 150,
        },
        {
            "code": "SPT-303",
            "name": "Pro Kabaddi League Finals",
            "venue": "Gachibowli Indoor Stadium, Hyderabad",
            "category": "sports",
            "dateTime": (now + timedelta(days=20)).isoformat(),
            "ticketPrice": 799.50,
            "seatsAvailable": 300,
        },
        {
            "code": "PAST-999",
            "name": "Coldplay Tribute Past Gig",
            "venue": "Hyderabad Arena",
            "category": "concert",
            "dateTime": (now - timedelta(days=3)).isoformat(),
            "ticketPrice": 900.00,
            "seatsAvailable": 50,
        },
    ]
    for item in events_to_create:
        response = client.post("/api/events", headers=admin_headers, json=item)
        assert response.status_code == 201


def test_search_filters_by_name_venue_and_category_excluding_past_events(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    seed_search_catalogue(client, admin_headers)

    name_response = client.get("/api/events/search", params={"name": "coldplay"})
    assert name_response.status_code == 200
    assert [item["code"] for item in name_response.json()] == ["MUS-101"]

    venue_response = client.get("/api/events/search", params={"venue": "hyderabad"})
    assert venue_response.status_code == 200
    assert [item["code"] for item in venue_response.json()] == ["CNF-202", "SPT-303"]

    combined_response = client.get(
        "/api/events/search",
        params={"venue": "hyderabad", "category": "SPORTS"},
    )
    assert combined_response.status_code == 200
    assert [item["code"] for item in combined_response.json()] == ["SPT-303"]


def test_search_filters_by_date_range_and_decimal_price_range(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    seed_search_catalogue(client, admin_headers)
    now = datetime.now(timezone.utc)

    from_date = (now + timedelta(days=10)).isoformat()
    to_date = (now + timedelta(days=15)).isoformat()
    date_response = client.get(
        "/api/events/search",
        params={"from": from_date, "to": to_date},
    )
    assert date_response.status_code == 200
    assert [item["code"] for item in date_response.json()] == ["CNF-202"]

    price_response = client.get(
        "/api/events/search",
        params={"minPrice": "700.00", "maxPrice": "1500.00"},
    )
    assert price_response.status_code == 200
    assert [item["code"] for item in price_response.json()] == ["CNF-202", "SPT-303"]

    empty_response = client.get("/api/events/search", params={"name": "nonexistent-festival"})
    assert empty_response.status_code == 200
    assert empty_response.json() == []


def test_search_rejects_invalid_dates_and_invalid_price_bounds(client: TestClient) -> None:
    bad_date_response = client.get("/api/events/search", params={"from": "not-a-date"})
    assert bad_date_response.status_code == 400

    bad_price_response = client.get("/api/events/search", params={"minPrice": "abc"})
    assert bad_price_response.status_code == 400

    inverted_price_response = client.get(
        "/api/events/search",
        params={"minPrice": "2000", "maxPrice": "500"},
    )
    assert inverted_price_response.status_code == 400


def test_search_escapes_sql_wildcards_and_rejects_price_overflow(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    seed_search_catalogue(client, admin_headers)

    percent_wildcard_response = client.get("/api/events/search", params={"name": "%"})
    assert percent_wildcard_response.status_code == 200
    assert percent_wildcard_response.json() == []

    overflow_price_response = client.get("/api/events/search", params={"maxPrice": "1e40"})
    assert overflow_price_response.status_code == 400
