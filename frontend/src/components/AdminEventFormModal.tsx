import { FormEvent, useEffect, useState } from "react";
import { ApiError } from "../api/client";
import { createEventRecord, EventWritePayload, updateEventRecord } from "../api/events";
import { EventCategory, EventFormValues, EventItem } from "../types";
import { EVENT_CATEGORIES, toLocalDateTimeInputValue } from "../utils/formatters";
import { useToast } from "./Toast";

interface AdminEventFormModalProps {
  isOpen: boolean;
  editingEvent: EventItem | null;
  onClose: () => void;
  onSaved: (savedEvent: EventItem) => void;
}

function buildInitialValues(editingEvent: EventItem | null): EventFormValues {
  if (editingEvent) {
    return {
      code: editingEvent.code,
      name: editingEvent.name,
      venue: editingEvent.venue,
      category: editingEvent.category,
      dateTime: toLocalDateTimeInputValue(editingEvent.dateTime),
      ticketPrice: String(editingEvent.ticketPrice),
      seatsAvailable: String(editingEvent.seatsAvailable),
    };
  }

  const defaultFuture = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  defaultFuture.setMinutes(0, 0, 0);

  return {
    code: "",
    name: "",
    venue: "",
    category: "concert",
    dateTime: toLocalDateTimeInputValue(defaultFuture.toISOString()),
    ticketPrice: "",
    seatsAvailable: "100",
  };
}

export function AdminEventFormModal({
  isOpen,
  editingEvent,
  onClose,
  onSaved,
}: AdminEventFormModalProps) {
  const { showSuccess, showError } = useToast();
  const [values, setValues] = useState<EventFormValues>(() => buildInitialValues(editingEvent));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setValues(buildInitialValues(editingEvent));
      setErrorMessage(null);
      setIsSubmitting(false);
    }
  }, [isOpen, editingEvent]);

  if (!isOpen) {
    return null;
  }

  function updateField<K extends keyof EventFormValues>(key: K, nextValue: EventFormValues[K]) {
    setValues((current) => ({ ...current, [key]: nextValue }));
    setErrorMessage(null);
  }

  async function handleSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    setErrorMessage(null);

    const parsedPrice = Number(values.ticketPrice);
    const parsedSeats = Number(values.seatsAvailable);
    const parsedDate = new Date(values.dateTime);

    if (!values.code.trim() || !values.name.trim() || !values.venue.trim()) {
      setErrorMessage("Code, event name, and venue are required.");
      return;
    }
    if (Number.isNaN(parsedDate.getTime())) {
      setErrorMessage("Please provide a valid event date and time.");
      return;
    }
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setErrorMessage("Ticket price must be zero or greater.");
      return;
    }
    if (!Number.isInteger(parsedSeats) || parsedSeats < 0) {
      setErrorMessage("Seats available must be a whole number of zero or greater.");
      return;
    }

    const payload: EventWritePayload = {
      code: values.code.trim().toUpperCase(),
      name: values.name.trim(),
      venue: values.venue.trim(),
      category: values.category,
      dateTime: parsedDate.toISOString(),
      ticketPrice: Math.round(parsedPrice * 100) / 100,
      seatsAvailable: parsedSeats,
    };

    setIsSubmitting(true);
    try {
      const saved = editingEvent
        ? await updateEventRecord(editingEvent.id, payload)
        : await createEventRecord(payload);
      showSuccess(
        editingEvent
          ? `Updated event ${saved.code}.`
          : `Created event ${saved.code}.`,
      );
      onSaved(saved);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Could not save event details.";
      setErrorMessage(message);
      showError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-event-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-ink/50 p-4 backdrop-blur-[2px]"
      onClick={(mouseEvent) => {
        if (mouseEvent.target === mouseEvent.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-lg rounded-xl border border-paper-border bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between gap-3">
          <h2 id="admin-event-modal-title" className="text-xl font-bold text-ink">
            {editingEvent ? `Edit Event (${editingEvent.code})` : "Create New Event"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-md px-2 py-1 text-sm font-medium text-ink-muted hover:bg-paper-subtle hover:text-ink"
          >
            Close
          </button>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-900"
          >
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-code-input" className="block text-sm font-medium text-ink">
                Event code
              </label>
              <input
                id="event-code-input"
                type="text"
                required
                maxLength={32}
                value={values.code}
                onChange={(event) => updateField("code", event.target.value)}
                placeholder="CON-205"
                className="mt-1 w-full rounded-lg border border-paper-border bg-paper px-3 py-2 font-mono text-sm uppercase text-ink focus:border-accent focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="event-category-select" className="block text-sm font-medium text-ink">
                Category
              </label>
              <select
                id="event-category-select"
                value={values.category}
                onChange={(event) =>
                  updateField("category", event.target.value as EventCategory)
                }
                className="mt-1 w-full rounded-lg border border-paper-border bg-paper px-3 py-2 text-sm text-ink focus:border-accent focus:bg-white"
              >
                {EVENT_CATEGORIES.map((categoryItem) => (
                  <option key={categoryItem.value} value={categoryItem.value}>
                    {categoryItem.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="event-name-input" className="block text-sm font-medium text-ink">
              Event name
            </label>
            <input
              id="event-name-input"
              type="text"
              required
              maxLength={200}
              value={values.name}
              onChange={(event) => updateField("name", event.target.value)}
              placeholder="Sunburn Arena Electronic Night"
              className="mt-1 w-full rounded-lg border border-paper-border bg-paper px-3 py-2 text-sm text-ink focus:border-accent focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="event-venue-input" className="block text-sm font-medium text-ink">
              Venue
            </label>
            <input
              id="event-venue-input"
              type="text"
              required
              maxLength={200}
              value={values.venue}
              onChange={(event) => updateField("venue", event.target.value)}
              placeholder="Jio World Garden, Mumbai"
              className="mt-1 w-full rounded-lg border border-paper-border bg-paper px-3 py-2 text-sm text-ink focus:border-accent focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <label htmlFor="event-datetime-input" className="block text-sm font-medium text-ink">
                Date & time
              </label>
              <input
                id="event-datetime-input"
                type="datetime-local"
                required
                value={values.dateTime}
                onChange={(event) => updateField("dateTime", event.target.value)}
                className="mt-1 w-full rounded-lg border border-paper-border bg-paper px-3 py-2 text-sm text-ink focus:border-accent focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="event-price-input" className="block text-sm font-medium text-ink">
                Price (₹)
              </label>
              <input
                id="event-price-input"
                type="number"
                required
                min="0"
                step="0.01"
                value={values.ticketPrice}
                onChange={(event) => updateField("ticketPrice", event.target.value)}
                placeholder="1499.00"
                className="mt-1 w-full rounded-lg border border-paper-border bg-paper px-3 py-2 text-sm tabular-nums text-ink focus:border-accent focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="event-seats-input" className="block text-sm font-medium text-ink">
                Seats available
              </label>
              <input
                id="event-seats-input"
                type="number"
                required
                min="0"
                step="1"
                value={values.seatsAvailable}
                onChange={(event) => updateField("seatsAvailable", event.target.value)}
                className="mt-1 w-full rounded-lg border border-paper-border bg-paper px-3 py-2 text-sm tabular-nums text-ink focus:border-accent focus:bg-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-paper-border pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-paper-border bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-paper-subtle"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-accent px-5 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
            >
              {isSubmitting
                ? "Saving..."
                : editingEvent
                  ? "Save Changes"
                  : "Create Event"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
