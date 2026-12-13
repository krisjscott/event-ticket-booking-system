import { EventCategory } from "../types";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

export function formatRupees(amount: number): string {
  return inrFormatter.format(amount);
}

export function formatEventDate(isoDateTime: string): string {
  const parsedDate = new Date(isoDateTime);
  return dateFormatter.format(parsedDate);
}

export function formatEventTime(isoDateTime: string): string {
  const parsedDate = new Date(isoDateTime);
  return timeFormatter.format(parsedDate);
}

export function formatDateTimeLabel(isoDateTime: string): string {
  return `${formatEventDate(isoDateTime)} · ${formatEventTime(isoDateTime)}`;
}

export function hasEventStarted(isoDateTime: string): boolean {
  return new Date(isoDateTime).getTime() <= Date.now();
}

export function toLocalDateTimeInputValue(isoDateTime: string): string {
  const date = new Date(isoDateTime);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export const EVENT_CATEGORIES: { value: EventCategory; label: string; badgeStyle: string }[] = [
  {
    value: "concert",
    label: "Concert",
    badgeStyle: "bg-amber-100 text-amber-950 border-amber-300/80",
  },
  {
    value: "conference",
    label: "Conference",
    badgeStyle: "bg-sky-100 text-sky-950 border-sky-300/80",
  },
  {
    value: "sports",
    label: "Sports",
    badgeStyle: "bg-emerald-100 text-emerald-950 border-emerald-300/80",
  },
  {
    value: "theatre",
    label: "Theatre",
    badgeStyle: "bg-rose-100 text-rose-950 border-rose-300/80",
  },
  {
    value: "comedy",
    label: "Comedy",
    badgeStyle: "bg-orange-100 text-orange-950 border-orange-300/80",
  },
  {
    value: "workshop",
    label: "Workshop",
    badgeStyle: "bg-stone-200 text-stone-900 border-stone-300",
  },
];

export function getCategoryPresentation(category: string): { label: string; badgeStyle: string } {
  const match = EVENT_CATEGORIES.find((item) => item.value === category);
  if (match) {
    return { label: match.label, badgeStyle: match.badgeStyle };
  }
  return {
    label: category,
    badgeStyle: "bg-stone-200 text-stone-900 border-stone-300",
  };
}
