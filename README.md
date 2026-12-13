# StagePass — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **Test-Driven Development (TDD)** using **FastAPI, SQLAlchemy 2.0, Alembic, and SQLite** on the backend and **React, TypeScript, Vite, and Tailwind CSS** on the frontend.

---

## Overview & Key Capabilities

StagePass enables visitors and registered attendees to discover live upcoming events, filter across multiple dimensions, reserve tickets with concurrency-safe seat accounting, and manage or cancel bookings prior to event start—while giving administrators full lifecycle control over both upcoming and past events.

### Core Domain Rules Enforced
1. **Unique Event Codes**: Event codes are trimmed and normalized to uppercase (`con-101` -> `CON-101`). Duplicate codes on creation or update are rejected with HTTP `409 DUPLICATE_EVENT_CODE` (backed by a database `UNIQUE` index).
2. **Whole-Number Ticket Validation**: Ticket quantities and seat additions require strict whole numbers (`>= 1`). Zero, negative, fractional (`2.5`), string, and oversubscribed requests return HTTP `400` without mutating seat counts.
3. **Concurrency-Safe Seat Decrements (No Overselling)**: Booking executes a single atomic conditional SQL update (`UPDATE events SET seats_available = seats_available - :tickets WHERE id = :id AND seats_available >= :tickets`). Under simultaneous requests for the last remaining seats, concurrent writers serialize cleanly (`PRAGMA busy_timeout=5000`) and excess requests receive HTTP `400 INSUFFICIENT_SEATS`.
4. **Exact Decimal (`BigDecimal`) Money Arithmetic & Price Snapshotting**: Prices use Python `decimal.Decimal` and SQLAlchemy `Numeric(12, 2, asdecimal=True)`—never floating-point math. Every booking snapshots `total_price = ticket_price * tickets` at booking time so later price edits never rewrite historical receipts.
5. **No Past-Event Bookings**: Events whose `starts_at` timestamp has passed cannot be booked (`400 EVENT_ALREADY_STARTED`) and are automatically excluded from the public live events feed.
6. **Single-Cancellation & Ownership Guard**: Only the user who created a booking can cancel it (`403` for other users), and only before the event starts (`400` once started). Cancellation executes an atomic `WHERE id = :id AND status = 'CONFIRMED'` transition (`409 BOOKING_ALREADY_CANCELLED` on double-cancel) and returns the tickets to `seats_available` in the same transaction.
7. **Referential Integrity on Event Deletion**: SQLite `PRAGMA foreign_keys=ON` + `ON DELETE RESTRICT` prevents deleting events that have existing booking records, returning HTTP `409 EVENT_HAS_BOOKINGS`.
8. **Public Live Feed vs. Admin Full Lifecycle Console**: Public `GET /api/events` and `GET /api/events/search` expose only live upcoming events, whereas `GET /api/events/admin` lets administrators view and manage both upcoming and past events.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend API** | Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.0, Alembic, PyJWT (`HS256`), `bcrypt` |
| **Database** | SQLite (persistent on-disk `app.db`, `PRAGMA foreign_keys=ON`, `PRAGMA busy_timeout=5000`) |
| **Frontend SPA** | React 18, TypeScript 5, Vite 6, Tailwind CSS 3, React Router 6 |
| **Testing** | `pytest`, `pytest-cov`, `httpx` (`TestClient`), multi-threaded concurrency verification, Playwright E2E checks |

---

## Application Screenshots

### 1. Public Upcoming Live Events Dashboard (Including Sold-Out Guard)
![Upcoming Live Events](docs/screenshots/01-events-list.png)

### 2. Multi-Criteria Search & Category Filtering
![Filtered Search Results](docs/screenshots/02-search-filtered.png)

### 3. Ticket Booking Modal with Live Total Calculation
![Ticket Booking Dialog](docs/screenshots/03-booking-dialog.png)

### 4. My Bookings & Pre-Start Cancellation Flow
![My Bookings Page](docs/screenshots/04-my-bookings.png)

### 5. Admin Full-Lifecycle Event Console (Live, Sold-Out & Past Events)
![Admin Event Catalogue](docs/screenshots/05-admin-events.png)

### 6. Mobile Responsive View (375px) & OpenAPI Specification (`/docs`)
| Mobile Responsive Layout | FastAPI Swagger Documentation |
| --- | --- |
| ![Mobile Responsive](docs/screenshots/06-mobile-responsive.png) | ![Swagger API Docs](docs/screenshots/07-swagger-api.png) |

---

## Local Setup & Running Instructions

### Prerequisites
- **Python 3.12+** with `venv`
- **Node.js 20+** and **npm**

### 1. Clone the Repository
```bash
git clone https://github.com/krisjscott/event-ticket-booking-system.git
cd event-ticket-booking-system
```

### 2. Backend Setup (`http://localhost:8000`)
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cp .env.example .env
alembic upgrade head
python -m scripts.seed

uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
- Interactive OpenAPI documentation is available at `http://localhost:8000/docs`.

#### Seeded Demo Accounts
Running `python -m scripts.seed` is idempotent and provisions two accounts plus 8 upcoming live events (including one sold-out show) and 2 past archived events:

| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@eventhub.dev` | `Admin@1234` |
| **Attendee** | `alex@example.com` | `User@1234` |

### 3. Frontend Setup (`http://localhost:5173`)
Open a second terminal from the repository root:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Running the Test Suite

Run the backend automated test and coverage suite from `backend/`:
```bash
cd backend
.venv/bin/pytest -v --cov=app --cov-report=term-missing
```
Every test runs against an isolated on-disk SQLite database file (`tmp_path / "test_booking.db"`), never `:memory:`.

See the full verbatim test execution and coverage report in **[docs/test-report.md](docs/test-report.md)**.

---

## API Reference Summary

| Method & Path | Access | Purpose |
| --- | --- | --- |
| `POST /api/auth/register` | Public | Register a new attendee account and return JWT |
| `POST /api/auth/login` | Public | Authenticate by email and password and return JWT |
| `GET /api/auth/me` | Authenticated | Fetch current authenticated user profile |
| `GET /api/events` | Public | List upcoming live events ordered soonest first |
| `GET /api/events/search` | Public | Filter live events by `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| `GET /api/events/admin` | Admin | List all events (both upcoming and past) for lifecycle management |
| `POST /api/events` | Admin | Create a new event with unique uppercase event code |
| `PUT /api/events/{id}` | Admin | Update event details |
| `DELETE /api/events/{id}` | Admin | Delete an unbooked event (`409` if bookings exist) |
| `POST /api/events/{id}/add-seats` | Admin | Release additional seats to an event |
| `POST /api/events/{id}/book` | Authenticated | Atomically book tickets and snapshot `Decimal` total price |
| `GET /api/bookings/me` | Authenticated | List caller's bookings newest first with embedded event details |
| `POST /api/bookings/{id}/cancel` | Authenticated (Owner) | Cancel a confirmed booking before event start and restore seats |

---

## My AI Usage

### AI Tools Used
- **Google Antigravity (Gemini)**: Used for architectural refinement, implementation planning, frontend component scaffolding (React + TypeScript + Tailwind CSS), API client typing, Playwright end-to-end verification scripting, and documentation structuring.
- **Planning Chat Assistant**: Used prior to coding to brainstorm the initial FastAPI + SQLAlchemy + React work breakdown and domain checklist.

### How I Used AI in My Workflow
1. **Requirements & Edge-Case Analysis**: Used AI to cross-check every requirement in the assessment specification against concrete failure modes—catching Python 3.12 compatibility issues with unmaintained `passlib` (opting for direct `bcrypt`), enforcing SQLite `PRAGMA foreign_keys=ON` and `busy_timeout=5000` on every connection, and choosing `Numeric(12, 2)` (`Decimal`) over floats for exact currency snapshots.
2. **Test-First Backend Verification**: Structured development around granular Red-Green-Refactor cycles—writing failing `pytest` specifications first (covering auth parity, duplicate codes on update, strict whole-number validation, multi-threaded last-seat contention, double-cancel prevention, and past-event guards) before implementing the minimal service and router logic.
3. **Frontend & Responsive Craft**: Accelerated React + Tailwind component construction (`EventsPage`, `SearchFilters`, `BookingDialog`, `MyBookingsPage`, `AdminEventsPage`) and verified both desktop (`1280px`) and mobile (`375px`) layouts using headless browser automation.

### Reflection on Workflow Impact
Using AI shifted time away from repetitive framework boilerplate (Pydantic alias configuration, React modal wiring, Tailwind table markup) and toward domain correctness and verification. At the same time, effective usage required actively steering architectural decisions—choosing `Decimal` pricing so API payloads stay intuitive, separating public upcoming event feeds from the admin full-lifecycle catalogue, enforcing clean self-documenting naming without noisy comments, and verifying every behavior through real database migrations and automated tests rather than trusting generated code blindly.
