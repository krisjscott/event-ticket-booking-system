import { BookingItem } from "../types";
import { apiRequest } from "./client";

export function bookEventTickets(eventId: number, tickets: number): Promise<BookingItem> {
  return apiRequest<BookingItem>(`/api/events/${eventId}/book`, {
    method: "POST",
    body: { tickets },
    requiresAuth: true,
  });
}

export function fetchMyBookings(): Promise<BookingItem[]> {
  return apiRequest<BookingItem[]>("/api/bookings/me", {
    requiresAuth: true,
  });
}

export function cancelUserBooking(bookingId: number): Promise<BookingItem> {
  return apiRequest<BookingItem>(`/api/bookings/${bookingId}/cancel`, {
    method: "POST",
    requiresAuth: true,
  });
}
