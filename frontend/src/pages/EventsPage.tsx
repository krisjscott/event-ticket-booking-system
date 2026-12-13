import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ApiError } from "../api/client";
import { fetchUpcomingEvents, searchUpcomingEvents } from "../api/events";
import { useAuth } from "../auth/AuthContext";
import { BookingDialog } from "../components/BookingDialog";
import { EmptyState } from "../components/EmptyState";
import { EventCard } from "../components/EventCard";
import { SearchFilters } from "../components/SearchFilters";
import { Spinner } from "../components/Spinner";
import { useToast } from "../components/Toast";
import { BookingItem, EventItem, EventSearchQuery } from "../types";

const EMPTY_FILTERS: EventSearchQuery = {
  name: "",
  venue: "",
  category: "",
  from: "",
  to: "",
  minPrice: "",
  maxPrice: "",
};

export function EventsPage() {
  const { user } = useAuth();
  const { showError } = useToast();
  const navigate = useNavigate();

  const [filters, setFilters] = useState<EventSearchQuery>(EMPTY_FILTERS);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const hasActiveFilters = useMemo(
    () => Object.values(filters).some((value) => Boolean(value && value.trim() !== "")),
    [filters],
  );

  const loadEvents = useCallback(async (activeFilters: EventSearchQuery, useSearch: boolean) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const results = useSearch
        ? await searchUpcomingEvents(activeFilters)
        : await fetchUpcomingEvents();
      setEvents(results);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Could not load upcoming events.";
      setErrorMessage(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      loadEvents(filters, hasActiveFilters);
    }, 220);

    return () => window.clearTimeout(timerId);
  }, [filters, hasActiveFilters, loadEvents]);

  function handleSelectBook(eventItem: EventItem) {
    if (!user) {
      showError("Please sign in to book tickets.");
      navigate("/login", { state: { from: "/" } });
      return;
    }
    setSelectedEvent(eventItem);
  }

  function handleBookingSuccess(booking: BookingItem) {
    setSelectedEvent(null);
    setEvents((currentEvents) =>
      currentEvents.map((item) => (item.id === booking.event.id ? booking.event : item)),
    );
  }

  function handleResetFilters() {
    setFilters(EMPTY_FILTERS);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Upcoming Live Events
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-muted sm:text-base">
            Browse concerts, tech conferences, theatre productions, and live sports with instant
            seat confirmation.
          </p>
        </div>
        {!isLoading && !errorMessage && (
          <p className="text-sm font-medium tabular-nums text-ink-muted">
            {events.length} {events.length === 1 ? "live event" : "live events"}
          </p>
        )}
      </div>

      <SearchFilters
        filters={filters}
        onChange={setFilters}
        onReset={handleResetFilters}
        hasActiveFilters={hasActiveFilters}
      />

      {errorMessage && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {errorMessage}
        </div>
      )}

      <div className="mt-7">
        {isLoading ? (
          <div className="flex min-h-[260px] items-center justify-center">
            <Spinner label="Loading upcoming events..." />
          </div>
        ) : events.length === 0 ? (
          <EmptyState
            title={hasActiveFilters ? "No matching live events" : "No upcoming events right now"}
            description={
              hasActiveFilters
                ? "Try broadening your date range, price limits, or search terms."
                : "New concerts, conferences, and shows will appear here once published."
            }
            action={
              hasActiveFilters ? (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-paper hover:opacity-90"
                >
                  Reset filters
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {events.map((eventItem) => (
              <EventCard
                key={eventItem.id}
                event={eventItem}
                onSelectBook={handleSelectBook}
              />
            ))}
          </div>
        )}
      </div>

      <BookingDialog
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onBooked={handleBookingSuccess}
      />
    </div>
  );
}
