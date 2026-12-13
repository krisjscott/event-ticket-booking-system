import { FormEvent, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ApiError } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { useToast } from "../components/Toast";

export function LoginPage() {
  const { user, login } = useAuth();
  const { showSuccess, showError } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const redirectPath = (location.state as { from?: string } | null)?.from ?? "/";

  if (user) {
    return <Navigate to={redirectPath} replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const signedInUser = await login(email.trim(), password);
      showSuccess(`Welcome back, ${signedInUser.name}.`);
      if (signedInUser.role === "ADMIN" && redirectPath === "/") {
        navigate("/admin/events", { replace: true });
      } else {
        navigate(redirectPath, { replace: true });
      }
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Could not sign in. Please try again.";
      setErrorMessage(message);
      showError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  function fillDemoUser() {
    setEmail("alex@example.com");
    setPassword("User@1234");
    setErrorMessage(null);
  }

  function fillDemoAdmin() {
    setEmail("admin@eventhub.dev");
    setPassword("Admin@1234");
    setErrorMessage(null);
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <div className="rounded-xl border border-paper-border bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Sign in to StagePass</h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Book live events, review your confirmed tickets, or manage the catalogue.
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-900"
          >
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-ink">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-lg border border-paper-border bg-paper px-3.5 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-accent focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-ink">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              className="mt-1.5 w-full rounded-lg border border-paper-border bg-paper px-3.5 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-accent focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="mt-6 border-t border-paper-border pt-5">
          <p className="text-xs font-medium text-ink-muted">Quick-fill seeded local accounts</p>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={fillDemoUser}
              className="rounded-lg border border-paper-border bg-paper px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-paper-subtle"
            >
              Demo Attendee
            </button>
            <button
              type="button"
              onClick={fillDemoAdmin}
              className="rounded-lg border border-paper-border bg-paper px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-paper-subtle"
            >
              Demo Admin
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-ink-muted">
          New to StagePass?{" "}
          <Link to="/register" className="font-semibold text-accent underline underline-offset-4">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
