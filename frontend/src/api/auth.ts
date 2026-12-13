import { AuthSession, User } from "../types";
import { apiRequest } from "./client";

export function registerAccount(name: string, email: string, password: string): Promise<AuthSession> {
  return apiRequest<AuthSession>("/api/auth/register", {
    method: "POST",
    body: { name, email, password },
  });
}

export function loginWithEmail(email: string, password: string): Promise<AuthSession> {
  return apiRequest<AuthSession>("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

export function fetchCurrentUser(): Promise<User> {
  return apiRequest<User>("/api/auth/me");
}
