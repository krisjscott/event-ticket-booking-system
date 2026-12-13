import { FormEvent, useEffect, useState } from "react";
import { bookEventTickets } from "../api/bookings";
import { ApiError } from "../api/client";
import { BookingItem, EventItem } from "../types";
import { formatDateTimeLabel, formatRupees } from "../utils/formatters";
import { useToast } from "./Toast";

interface BookingDialogProps {
  event: EventItem | null;
  onClose: () => void;
  onBooked: (booking: BookingItem) => void;
}

export function BookingDialog({ event, onClose, onBooked }: BookingDialogProps) {
  const { showSuccess, showError } = useToast();
  const [ticketInput, setTicketInput] = useState("1");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (event) {
      setTicketInput("1");
      setErrorMessage(null);
      setIsSubmitting(false);
    }
  }, [event]);

  useEffect(() => {
    if (!event) {
      return;
    }
    function handleEscape(keyboardEvent: KeyboardEvent) {
      if (keyboardEvent.key === "Escape" && !isSubmitting) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [event, isSubmitting, onClose]);

  if (!event) {
    return null;
  }

  const activeEvent = event;
  const parsedTickets = Number(ticketInput);
  const isValidInteger =
    ticketInput.trim() !== "" &&
    Number.isInteger(parsedTickets) &&
    parsedTickets >= 1 &&
    parsedTickets <= activeEvent.seatsAvailable;

  const estimatedTotal = isValidInteger
    ? Math.round(activeEvent.ticketPrice * parsedTickets * 100) / 100
    : 0;

  function adjustCount(delta: number) {
    const current = Number.isInteger(parsedTickets) ? parsedTickets : 1;
    const nextValue = Math.min(activeEvent.seatsAvailable, Math.max(1, current + delta));
    setTicketInput(String(nextValue));
    setErrorMessage(null);
  }

  async function handleConfirmBooking(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    setErrorMessage(null);

    if (!Number.isInteger(parsedTickets) || parsedTickets < 1) {
      setErrorMessage("Ticket count must be a whole number of at least 1.");
      return;
    }
    if (parsedTickets > activeEvent.seatsAvailable) {
      setErrorMessage(`Only ${activeEvent.seatsAvailable} seats are left for this event.`);
      return;
    }

    setIsSubmitting(true);
    try {
      const booking = await bookEventTickets(activeEvent.id, parsedTickets);
      showSuccess(
        `Booked ${booking.tickets} ${booking.tickets === 1 ? "ticket" : "tickets"} for ${activeEvent.name}.`,
      );
      onBooked(booking);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Could not complete booking.";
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
      aria-labelledby="booking-dialog-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px]"
      onClick={(mouseEvent) => {
        if (mouseEvent.target === mouseEvent.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-md rounded-xl border border-paper-border bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-semibold text-ink-faint">
              {activeEvent.code}
            </span>
            <h2 id="booking-dialog-title" className="mt-1 text-xl font-bold text-ink">
              {activeEvent.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-md px-2 py-1 text-sm font-medium text-ink-muted hover:bg-paper-subtle hover:text-ink"
          >
            Close
          </button>
        </div>

        <div className="mt-4 rounded-lg border border-paper-border bg-paper p-3.5 text-sm">
          <p className="font-medium text-ink">{activeEvent.venue}</p>
          <p className="mt-1 tabular-nums text-ink-muted">
            {formatDateTimeLabel(activeEvent.dateTime)}
          </p>
          <div className="mt-2.5 flex items-center justify-between border-t border-paper-border pt-2.5 text-xs font-semibold">
            <span className="text-ink-muted">
              Price per ticket: {formatRupees(activeEvent.ticketPrice)}
            </span>
            <span className="tabular-nums text-ink">
              {activeEvent.seatsAvailable} seats available
            </span>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-900"
          >
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleConfirmBooking} className="mt-5 space-y-5">
          <div>
            <label htmlFor="ticket-quantity-input" className="block text-sm font-medium text-ink">
              Number of tickets
            </label>
            <div className="mt-2 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => adjustCount(-1)}
                disabled={isSubmitting || parsedTickets <= 1}
                aria-label="Decrease ticket count"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-paper-border bg-paper text-base font-bold text-ink hover:bg-paper-subtle disabled:opacity-40"
              >
                −
              </button>
              <input
                id="ticket-quantity-input"
                type="number"
                min={1}
                max={activeEvent.seatsAvailable}
                step={1}
                required
                value={ticketInput}
                onChange={(changeEvent) => {
                  setTicketInput(changeEvent.target.value);
                  setErrorMessage(null);
                }}
                className="h-10 w-24 rounded-lg border border-paper-border bg-white px-3 text-center text-base font-semibold tabular-nums text-ink focus:border-accent"
              />
              <button
                type="button"
                onClick={() => adjustCount(1)}
                disabled={isSubmitting || parsedTickets >= activeEvent.seatsAvailable}
                aria-label="Increase ticket count"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-paper-border bg-paper text-base font-bold text-ink hover:bg-paper-subtle disabled:opacity-40"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-paper-border bg-paper-subtle px-4 py-3">
            <span className="text-sm font-medium text-ink-muted">Total payable</span>
            <span className="text-xl font-bold tabular-nums text-ink">
              {formatRupees(estimatedTotal)}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5">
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
              disabled={isSubmitting || !isValidInteger}
              className="rounded-lg bg-accent px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? "Booking..." : "Confirm Booking"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
