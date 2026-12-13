import { EventItem } from "../types";
import {
  formatDateTimeLabel,
  formatRupees,
  getCategoryPresentation,
  hasEventStarted,
} from "../utils/formatters";

interface EventCardProps {
  event: EventItem;
  onSelectBook: (event: EventItem) => void;
}

export function EventCard({ event, onSelectBook }: EventCardProps) {
  const categoryInfo = getCategoryPresentation(event.category);
  const isSoldOut = event.seatsAvailable <= 0;
  const alreadyStarted = hasEventStarted(event.dateTime);
  const isBookDisabled = isSoldOut || alreadyStarted;

  let buttonLabel = "Book Tickets";
  if (alreadyStarted) {
    buttonLabel = "Event Started";
  } else if (isSoldOut) {
    buttonLabel = "Sold Out";
  }

  const isLowAvailability = !isSoldOut && event.seatsAvailable <= 25;

  return (
    <article className="flex flex-col justify-between rounded-xl border border-paper-border bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${categoryInfo.badgeStyle}`}
          >
            {categoryInfo.label}
          </span>
          <span className="font-mono text-xs font-medium text-ink-faint">{event.code}</span>
        </div>

        <h2 className="mt-3.5 text-lg font-bold leading-snug tracking-tight text-ink">
          {event.name}
        </h2>

        <dl className="mt-3.5 space-y-2 text-sm text-ink-muted">
          <div className="flex items-start gap-2">
            <dt className="sr-only">Date and time</dt>
            <svg
              className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5"
              />
            </svg>
            <dd className="tabular-nums font-medium text-ink">
              {formatDateTimeLabel(event.dateTime)}
            </dd>
          </div>

          <div className="flex items-start gap-2">
            <dt className="sr-only">Venue</dt>
            <svg
              className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"
              />
            </svg>
            <dd>{event.venue}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex items-end justify-between gap-3 border-t border-dashed border-paper-border pt-4">
        <div>
          <p className="text-lg font-bold tabular-nums text-ink">
            {formatRupees(event.ticketPrice)}
          </p>
          <p
            className={`mt-0.5 text-xs font-medium tabular-nums ${
              isSoldOut
                ? "text-red-700"
                : isLowAvailability
                  ? "text-amber-800"
                  : "text-ink-muted"
            }`}
          >
            {isSoldOut
              ? "No seats remaining"
              : `${event.seatsAvailable} of ${event.seatsTotal} seats left`}
          </p>
        </div>

        <button
          type="button"
          disabled={isBookDisabled}
          onClick={() => onSelectBook(event)}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            isBookDisabled
              ? "cursor-not-allowed border border-paper-border bg-paper-subtle text-ink-faint"
              : "bg-accent text-white hover:bg-accent-hover"
          }`}
        >
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}
