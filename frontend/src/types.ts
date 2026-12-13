export type UserRole = "USER" | "ADMIN";

export type EventCategory =
  | "concert"
  | "conference"
  | "sports"
  | "theatre"
  | "comedy"
  | "workshop";

export type BookingStatus = "CONFIRMED" | "CANCELLED";

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthSession {
  token: string;
  user: User;
}

export interface EventItem {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  seatsTotal: number;
}

export interface EventFormValues {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: string;
}

export interface EventSearchQuery {
  name?: string;
  venue?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
}

export interface BookingItem {
  id: number;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event: EventItem;
}
