import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { cancelUserBooking, fetchMyBookings } from "../api/bookings";
import { ApiError } from "../api/client";
import { EmptyState } from "../components/EmptyState";
import { Spinner } from "../components/Spinner";
import { useToast } from "../components/Toast";
import { BookingItem } from "../types";
import {
  formatDateTimeLabel,
  formatRupees,
  getCategoryPresentation,
  hasEventStarted,
} from "../utils/formatters";

export function MyBookingsPage() {
  const { showSuccess, showError } = useToast();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmingBookingId, setConfirmingBookingId] = useState<number | null>(null);
  const [cancellingBookingId, setCancellingBookingId] = useState<number | null>(null);

  const loadBookings = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const items = await fetchMyBookings();
      setBookings(items);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Could not load your bookings.";
      setErrorMessage(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  async function handleConfirmCancel(bookingId: number) {
    setCancellingBookingId(bookingId);
    try {
      const updatedBooking = await cancelUserBooking(bookingId);
      setBookings((current) =>
        current.map((item) => (item.id === updatedBooking.id ? updatedBooking : item)),
      );
      setConfirmingBookingId(null);
      showSuccess(
        `Booking #${updatedBooking.id} cancelled and ${updatedBooking.tickets} ${
          updatedBooking.tickets === 1 ? "seat" : "seats"
        } returned.`,
      );
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Could not cancel booking.";
      showError(message);
    } finally {
      setCancellingBookingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink">My Bookings</h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Your confirmed passes and booking history. Cancellations refund seats prior to event
            start.
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex items-center self-start rounded-lg border border-paper-border bg-white px-3.5 py-2 text-sm font-semibold text-ink hover:bg-paper-subtle sm:self-auto"
        >
          Browse live events
        </Link>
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
        <div className="flex min-h-[240px] items-center justify-center">
          <Spinner label="Loading your bookings..." />
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          description="When you book tickets for a concert, conference, or match, your pass will appear here."
          action={
            <Link
              to="/"
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              Explore live events
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const categoryInfo = getCategoryPresentation(booking.event.category);
            const eventStarted = hasEventStarted(booking.event.dateTime);
            const isConfirmed = booking.status === "CONFIRMED";
            const canCancel = isConfirmed && !eventStarted;
            const isConfirmingThis = confirmingBookingId === booking.id;
            const isCancellingThis = cancellingBookingId === booking.id;

            return (
              <article
                key={booking.id}
                className="rounded-xl border border-paper-border bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-paper-border pb-3.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-semibold text-ink-muted">
                      BOOKING #{booking.id}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${
                        isConfirmed
                          ? "border-emerald-300 bg-emerald-100 text-emerald-950"
                          : "border-stone-300 bg-stone-200 text-stone-800"
                      }`}
                    >
                      {isConfirmed ? "Confirmed" : "Cancelled"}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${categoryInfo.badgeStyle}`}
                    >
                      {categoryInfo.label}
                    </span>
                  </div>

                  <span className="text-xs tabular-nums text-ink-faint">
                    Booked {formatDateTimeLabel(booking.bookedAt)}
                  </span>
                </div>

                <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-ink">{booking.event.name}</h2>
                      <span className="font-mono text-xs text-ink-faint">
                        ({booking.event.code})
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-ink-muted">{booking.event.venue}</p>
                    <p className="mt-1 text-sm font-medium tabular-nums text-ink">
                      Event time: {formatDateTimeLabel(booking.event.dateTime)}
                    </p>
                    {booking.cancelledAt && (
                      <p className="mt-1 text-xs tabular-nums text-ink-faint">
                        Cancelled on {formatDateTimeLabel(booking.cancelledAt)}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col items-start gap-3 sm:items-end">
                    <div className="sm:text-right">
                      <p className="text-xs font-medium text-ink-muted">
                        {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"} · Total
                        paid
                      </p>
                      <p className="text-xl font-bold tabular-nums text-ink">
                        {formatRupees(booking.totalPrice)}
                      </p>
                    </div>

                    {canCancel && !isConfirmingThis && (
                      <button
                        type="button"
                        onClick={() => setConfirmingBookingId(booking.id)}
                        className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-900 transition-colors hover:bg-red-100"
                      >
                        Cancel Booking
                      </button>
                    )}

                    {canCancel && isConfirmingThis && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isCancellingThis}
                          onClick={() => setConfirmingBookingId(null)}
                          className="rounded-lg border border-paper-border bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-paper-subtle"
                        >
                          Keep
                        </button>
                        <button
                          type="button"
                          disabled={isCancellingThis}
                          onClick={() => handleConfirmCancel(booking.id)}
                          className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                        >
                          {isCancellingThis ? "Cancelling..." : "Confirm Cancel"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
