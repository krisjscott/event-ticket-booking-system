# Automated Test Suite & Coverage Report

## Command Executed
```bash
cd backend
.venv/bin/pytest -v --cov=app --cov-report=term-missing
```

## Test Output
```text
============================= test session starts ==============================
platform linux -- Python 3.12.3, pytest-8.3.4, pluggy-1.7.0 -- backend/.venv/bin/python3
cachedir: .pytest_cache
rootdir: backend
plugins: anyio-4.16.0, cov-6.0.0
collecting ... collected 36 items

tests/test_auth.py::test_register_creates_user_with_hashed_password_and_returns_token PASSED [  2%]
tests/test_auth.py::test_register_rejects_duplicate_email_case_insensitively PASSED [  5%]
tests/test_auth.py::test_register_rejects_short_password_and_invalid_email PASSED [  8%]
tests/test_auth.py::test_login_returns_token_and_user_for_valid_credentials PASSED [ 11%]
tests/test_auth.py::test_login_returns_same_401_error_for_wrong_password_and_unknown_email PASSED [ 13%]
tests/test_auth.py::test_current_user_route_rejects_missing_invalid_or_expired_token PASSED [ 16%]
tests/test_auth.py::test_current_user_route_returns_authenticated_user PASSED [ 19%]
tests/test_auth.py::test_require_admin_rejects_regular_user_and_allows_admin PASSED [ 22%]
tests/test_auth.py::test_register_rejects_multibyte_password_exceeding_72_utf8_bytes PASSED [ 25%]
tests/test_bookings.py::test_booking_decrements_seats_and_snapshots_decimal_total_price PASSED [ 27%]
tests/test_bookings.py::test_booking_rejects_invalid_ticket_counts_without_changing_seats PASSED [ 30%]
tests/test_bookings.py::test_booking_rejects_past_event_unauthenticated_user_and_missing_event PASSED [ 33%]
tests/test_bookings.py::test_deleting_event_with_existing_booking_returns_409 PASSED [ 36%]
tests/test_bookings.py::test_my_bookings_returns_only_logged_in_users_bookings_newest_first PASSED [ 38%]
tests/test_bookings.py::test_concurrent_bookings_for_limited_seats_never_oversell PASSED [ 41%]
tests/test_cancel.py::test_owner_can_cancel_booking_and_seats_are_returned PASSED [ 44%]
tests/test_cancel.py::test_cancelling_booking_twice_returns_409_without_double_crediting_seats PASSED [ 47%]
tests/test_cancel.py::test_non_owner_unauthenticated_and_unknown_booking_cancel_errors PASSED [ 50%]
tests/test_cancel.py::test_cannot_cancel_booking_after_event_has_started PASSED [ 52%]
tests/test_events_crud.py::test_admin_can_create_event_with_normalized_code_and_decimal_price PASSED [ 55%]
tests/test_events_crud.py::test_create_event_rejects_duplicate_code_case_insensitively PASSED [ 58%]
tests/test_events_crud.py::test_create_event_requires_admin_role PASSED  [ 61%]
tests/test_events_crud.py::test_create_event_rejects_fractional_seats_and_negative_price PASSED [ 63%]
tests/test_events_crud.py::test_public_list_events_returns_only_upcoming_events_sorted_soonest_first PASSED [ 66%]
tests/test_events_crud.py::test_admin_list_events_returns_both_past_and_upcoming_events PASSED [ 69%]
tests/test_events_crud.py::test_admin_can_update_event_and_duplicate_code_on_update_is_rejected PASSED [ 72%]
tests/test_events_crud.py::test_admin_can_add_seats_and_invalid_seat_counts_are_rejected PASSED [ 75%]
tests/test_events_crud.py::test_admin_can_delete_unbooked_event PASSED   [ 77%]
tests/test_events_crud.py::test_event_and_seat_endpoints_reject_numeric_overflow_values PASSED [ 80%]
tests/test_events_search.py::test_search_filters_by_name_venue_and_category_excluding_past_events PASSED [ 83%]
tests/test_events_search.py::test_search_filters_by_date_range_and_decimal_price_range PASSED [ 86%]
tests/test_events_search.py::test_search_rejects_invalid_dates_and_invalid_price_bounds PASSED [ 88%]
tests/test_events_search.py::test_search_escapes_sql_wildcards_and_rejects_price_overflow PASSED [ 91%]
tests/test_health.py::test_health_route_returns_ok PASSED                [ 94%]
tests/test_health.py::test_unknown_route_returns_standard_error_shape PASSED [ 97%]
tests/test_seed.py::test_seed_database_creates_demo_accounts_live_and_past_events_idempotently PASSED [100%]

---------- coverage: platform linux, python 3.12.3-final-0 -----------
Name                       Stmts   Miss  Cover   Missing
--------------------------------------------------------
app/__init__.py                0      0   100%
app/config.py                 16      0   100%
app/database.py               25      4    84%   33-37
app/errors.py                 51      0   100%
app/main.py                   20      0   100%
app/models/__init__.py         5      0   100%
app/models/booking.py         22      0   100%
app/models/event.py           31      0   100%
app/models/user.py            16      0   100%
app/routers/__init__.py        0      0   100%
app/routers/auth.py           17      0   100%
app/routers/bookings.py       16      0   100%
app/routers/events.py         43      0   100%
app/schemas/__init__.py        0      0   100%
app/schemas/auth.py           31      1    97%   16
app/schemas/booking.py        27      0   100%
app/schemas/event.py         137     21    85%   15, 21, 24-25, 28, 36-37, 40, 60, 78, 133, 136, 143, 149-151, 156-158, 164, 171
app/security.py               51      4    92%   73, 80-81, 88
app/services/__init__.py       0      0   100%
app/services/auth.py          32      3    91%   29-31
app/services/bookings.py      56      1    98%   126
app/services/events.py       151     19    87%   43-44, 74-75, 119-121, 167, 211, 214, 223-231, 235-237
--------------------------------------------------------
TOTAL                        747     53    93%

======================== 36 passed in 12.47s =========================
```

## Frontend TypeScript & Production Bundle Verification
```text
> event-ticket-booking-frontend@1.0.0 build
> tsc -b && vite build

vite v6.4.6 building for production...
✓ 52 modules transformed.
dist/index.html                   0.82 kB │ gzip:  0.47 kB
dist/assets/index-CVTy2C27.css   20.81 kB │ gzip:  4.48 kB
dist/assets/index-CCNlGd34.js   218.68 kB │ gzip: 66.09 kB
✓ built in 4.92s
```
