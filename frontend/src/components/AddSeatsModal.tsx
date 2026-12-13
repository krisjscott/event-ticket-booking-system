import { FormEvent, useEffect, useState } from "react";
import { ApiError } from "../api/client";
import { addSeatsToEventRecord } from "../api/events";
import { EventItem } from "../types";
import { useToast } from "./Toast";

interface AddSeatsModalProps {
  event: EventItem | null;
  onClose: () => void;
  onUpdated: (updatedEvent: EventItem) => void;
}

export function AddSeatsModal({ event, onClose, onUpdated }: AddSeatsModalProps) {
  const { showSuccess, showError } = useToast();
  const [seatsInput, setSeatsInput] = useState("50");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (event) {
      setSeatsInput("50");
      setErrorMessage(null);
      setIsSubmitting(false);
    }
  }, [event]);

  if (!event) {
    return null;
  }

  const targetEvent = event;
  const parsedSeats = Number(seatsInput);
  const isValidCount =
    seatsInput.trim() !== "" && Number.isInteger(parsedSeats) && parsedSeats >= 1;

  async function handleSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    setErrorMessage(null);

    if (!isValidCount) {
      setErrorMessage("Please enter a whole number of at least 1 seat.");
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await addSeatsToEventRecord(targetEvent.id, parsedSeats);
      showSuccess(`Added ${parsedSeats} seats to ${updated.name}.`);
      onUpdated(updated);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Could not add seats.";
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
      aria-labelledby="add-seats-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px]"
      onClick={(mouseEvent) => {
        if (mouseEvent.target === mouseEvent.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-sm rounded-xl border border-paper-border bg-white p-6 shadow-xl">
        <h2 id="add-seats-modal-title" className="text-lg font-bold text-ink">
          Add Seats · {targetEvent.code}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">{targetEvent.name}</p>

        <div className="mt-4 rounded-lg border border-paper-border bg-paper p-3 text-xs tabular-nums text-ink-muted">
          Current capacity:{" "}
          <span className="font-semibold text-ink">
            {targetEvent.seatsAvailable} available / {targetEvent.seatsTotal} total
          </span>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900"
          >
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="add-seats-count" className="block text-sm font-medium text-ink">
              Additional seats to release
            </label>
            <input
              id="add-seats-count"
              type="number"
              min="1"
              step="1"
              required
              value={seatsInput}
              onChange={(changeEvent) => {
                setSeatsInput(changeEvent.target.value);
                setErrorMessage(null);
              }}
              className="mt-1.5 w-full rounded-lg border border-paper-border bg-paper px-3 py-2 text-sm font-semibold tabular-nums text-ink focus:border-accent focus:bg-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-paper-border bg-white px-3.5 py-2 text-sm font-medium text-ink hover:bg-paper-subtle"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !isValidCount}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
            >
              {isSubmitting ? "Adding..." : "Add Seats"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
