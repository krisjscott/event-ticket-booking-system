import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError } from "../api/client";
import { deleteEventRecord, fetchAllAdminEvents } from "../api/events";
import { AddSeatsModal } from "../components/AddSeatsModal";
import { AdminEventFormModal } from "../components/AdminEventFormModal";
import { EmptyState } from "../components/EmptyState";
import { Spinner } from "../components/Spinner";
import { useToast } from "../components/Toast";
import { EventItem } from "../types";
import {
  formatDateTimeLabel,
  formatRupees,
  getCategoryPresentation,
  hasEventStarted,
} from "../utils/formatters";

type LifecycleFilter = "all" | "upcoming" | "past";

export function AdminEventsPage() {
  const { showSuccess, showError } = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lifecycleTab, setLifecycleTab] = useState<LifecycleFilter>("all");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [addSeatsTarget, setAddSeatsTarget] = useState<EventItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadAllEvents = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const items = await fetchAllAdminEvents();
      setEvents(items);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Could not load event catalogue.";
      setErrorMessage(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllEvents();
  }, [loadAllEvents]);

  const counts = useMemo(() => {
    let upcoming = 0;
    let past = 0;
    events.forEach((item) => {
      if (hasEventStarted(item.dateTime)) {
        past += 1;
      } else {
        upcoming += 1;
      }
    });
    return { all: events.length, upcoming, past };
  }, [events]);

  const visibleEvents = useMemo(() => {
    if (lifecycleTab === "upcoming") {
      return events.filter((item) => !hasEventStarted(item.dateTime));
    }
    if (lifecycleTab === "past") {
      return events.filter((item) => hasEventStarted(item.dateTime));
    }
    return events;
  }, [events, lifecycleTab]);

  function openCreateModal() {
    setEditingEvent(null);
    setIsFormOpen(true);
  }

  function openEditModal(eventItem: EventItem) {
    setEditingEvent(eventItem);
    setIsFormOpen(true);
  }

  function handleEventSaved(savedEvent: EventItem) {
    setIsFormOpen(false);
    setEditingEvent(null);
    setEvents((current) => {
      const exists = current.some((item) => item.id === savedEvent.id);
      const updatedList = exists
        ? current.map((item) => (item.id === savedEvent.id ? savedEvent : item))
        : [savedEvent, ...current];
      return [...updatedList].sort(
        (left, right) =>
          new Date(right.dateTime).getTime() - new Date(left.dateTime).getTime(),
      );
    });
  }

  function handleSeatsAdded(updatedEvent: EventItem) {
    setAddSeatsTarget(null);
    setEvents((current) =>
      current.map((item) => (item.id === updatedEvent.id ? updatedEvent : item)),
    );
  }

  async function handleConfirmDelete(eventItem: EventItem) {
    setDeletingId(eventItem.id);
    try {
      await deleteEventRecord(eventItem.id);
      setEvents((current) => current.filter((item) => item.id !== eventItem.id));
      setConfirmDeleteId(null);
      showSuccess(`Deleted event ${eventItem.code}.`);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Could not delete event.";
      showError(message);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink">
            Admin Event Catalogue
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Manage both upcoming live events and past archived events, release extra seat blocks,
            or update schedules.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
        >
          + Add New Event
        </button>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        {(
          [
            { key: "all", label: `All Events (${counts.all})` },
            { key: "upcoming", label: `Live & Upcoming (${counts.upcoming})` },
            { key: "past", label: `Past Events (${counts.past})` },
          ] as { key: LifecycleFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setLifecycleTab(tab.key)}
            className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold tabular-nums transition-colors ${
              lifecycleTab === tab.key
                ? "border-ink bg-ink text-paper"
                : "border-paper-border bg-white text-ink-muted hover:text-ink"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {errorMessage}
        </div>
      )}

      {isLoading ? (
        <div className="flex min-h-[260px] items-center justify-center">
          <Spinner label="Loading event catalogue..." />
        </div>
      ) : visibleEvents.length === 0 ? (
        <EmptyState
          title="No events in this view"
          description="Create a new event or switch tabs to view upcoming and past events."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              + Add New Event
            </button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-paper-border bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-paper-border text-left text-sm">
              <thead className="bg-paper-subtle text-xs font-semibold text-ink-muted">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Event
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Schedule
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Price
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Seats
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-paper-border">
                {visibleEvents.map((eventItem) => {
                  const categoryInfo = getCategoryPresentation(eventItem.category);
                  const isPast = hasEventStarted(eventItem.dateTime);
                  const isSoldOut = eventItem.seatsAvailable <= 0;
                  const isConfirmingDelete = confirmDeleteId === eventItem.id;
                  const isDeletingThis = deletingId === eventItem.id;

                  return (
                    <tr key={eventItem.id} className="hover:bg-paper/60">
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-ink-muted">
                            {eventItem.code}
                          </span>
                          <span
                            className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${categoryInfo.badgeStyle}`}
                          >
                            {categoryInfo.label}
                          </span>
                        </div>
                        <p className="mt-1 font-semibold text-ink">{eventItem.name}</p>
                        <p className="text-xs text-ink-muted">{eventItem.venue}</p>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-xs tabular-nums text-ink">
                        {formatDateTimeLabel(eventItem.dateTime)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        {isPast ? (
                          <span className="inline-flex rounded-md border border-stone-300 bg-stone-200 px-2 py-0.5 text-xs font-semibold text-stone-800">
                            Past
                          </span>
                        ) : isSoldOut ? (
                          <span className="inline-flex rounded-md border border-red-300 bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-900">
                            Sold Out
                          </span>
                        ) : (
                          <span className="inline-flex rounded-md border border-emerald-300 bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-950">
                            Live
                          </span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums text-ink">
                        {formatRupees(eventItem.ticketPrice)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs font-medium tabular-nums text-ink">
                        {eventItem.seatsAvailable} / {eventItem.seatsTotal}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        {isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isDeletingThis}
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md border border-paper-border bg-white px-2.5 py-1 text-xs font-semibold text-ink hover:bg-paper-subtle"
                            >
                              Keep
                            </button>
                            <button
                              type="button"
                              disabled={isDeletingThis}
                              onClick={() => handleConfirmDelete(eventItem)}
                              className="rounded-md bg-red-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                            >
                              {isDeletingThis ? "Deleting..." : "Confirm"}
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setAddSeatsTarget(eventItem)}
                              className="rounded-md border border-paper-border bg-paper px-2.5 py-1 text-xs font-semibold text-ink hover:bg-paper-subtle"
                            >
                              + Seats
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(eventItem)}
                              className="rounded-md border border-paper-border bg-white px-2.5 py-1 text-xs font-semibold text-ink hover:bg-paper-subtle"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(eventItem.id)}
                              className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-900 hover:bg-red-100"
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <AdminEventFormModal
        isOpen={isFormOpen}
        editingEvent={editingEvent}
        onClose={() => {
          setIsFormOpen(false);
          setEditingEvent(null);
        }}
        onSaved={handleEventSaved}
      />

      <AddSeatsModal
        event={addSeatsTarget}
        onClose={() => setAddSeatsTarget(null)}
        onUpdated={handleSeatsAdded}
      />
    </div>
  );
}
