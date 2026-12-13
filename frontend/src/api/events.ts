import { EventCategory, EventItem, EventSearchQuery } from "../types";
import { apiRequest } from "./client";

export interface EventWritePayload {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export function fetchUpcomingEvents(): Promise<EventItem[]> {
  return apiRequest<EventItem[]>("/api/events");
}

export function searchUpcomingEvents(filters: EventSearchQuery): Promise<EventItem[]> {
  return apiRequest<EventItem[]>("/api/events/search", {
    query: {
      name: filters.name,
      venue: filters.venue,
      category: filters.category,
      from: filters.from,
      to: filters.to,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
    },
  });
}

export function fetchAllAdminEvents(): Promise<EventItem[]> {
  return apiRequest<EventItem[]>("/api/events/admin", { requiresAuth: true });
}

export function createEventRecord(payload: EventWritePayload): Promise<EventItem> {
  return apiRequest<EventItem>("/api/events", {
    method: "POST",
    body: payload,
    requiresAuth: true,
  });
}

export function updateEventRecord(
  eventId: number,
  payload: Partial<EventWritePayload>,
): Promise<EventItem> {
  return apiRequest<EventItem>(`/api/events/${eventId}`, {
    method: "PUT",
    body: payload,
    requiresAuth: true,
  });
}

export function deleteEventRecord(eventId: number): Promise<void> {
  return apiRequest<void>(`/api/events/${eventId}`, {
    method: "DELETE",
    requiresAuth: true,
  });
}

export function addSeatsToEventRecord(eventId: number, seats: number): Promise<EventItem> {
  return apiRequest<EventItem>(`/api/events/${eventId}/add-seats`, {
    method: "POST",
    body: { seats },
    requiresAuth: true,
  });
}
