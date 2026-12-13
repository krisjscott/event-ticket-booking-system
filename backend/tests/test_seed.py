from fastapi.testclient import TestClient
from sqlalchemy.orm import Session


def test_seed_database_creates_demo_accounts_live_and_past_events_idempotently(
    client: TestClient,
    db_session: Session,
) -> None:
    from scripts.seed import seed_database

    seed_database(db_session)
    seed_database(db_session)

    public_events = client.get("/api/events").json()
    assert len(public_events) == 8
    assert any(item["seatsAvailable"] == 0 for item in public_events)

    admin_login = client.post(
        "/api/auth/login",
        json={"email": "admin@eventhub.dev", "password": "Admin@1234"},
    )
    assert admin_login.status_code == 200
    admin_token = admin_login.json()["token"]

    all_admin_events = client.get(
        "/api/events/admin",
        headers={"Authorization": f"Bearer {admin_token}"},
    ).json()
    assert len(all_admin_events) == 10

    user_login = client.post(
        "/api/auth/login",
        json={"email": "alex@example.com", "password": "User@1234"},
    )
    assert user_login.status_code == 200
    user_token = user_login.json()["token"]

    demo_bookings = client.get(
        "/api/bookings/me",
        headers={"Authorization": f"Bearer {user_token}"},
    ).json()
    assert len(demo_bookings) >= 1
