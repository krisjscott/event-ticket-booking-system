from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.errors import register_error_handlers
from app.routers.auth import router as auth_router
from app.routers.bookings import router as bookings_router
from app.routers.events import router as events_router


def create_app() -> FastAPI:
    settings = get_settings()
    application = FastAPI(title="Event Ticket Booking System API", version="1.0.0")

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_error_handlers(application)
    application.include_router(auth_router)
    application.include_router(events_router)
    application.include_router(bookings_router)

    @application.get("/api/health")
    def get_health() -> dict[str, str]:
        return {"status": "ok"}

    return application


app = create_app()
