import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useToast } from "./Toast";

export function NavBar() {
  const { user, isAdmin, logout } = useAuth();
  const { showSuccess } = useToast();
  const navigate = useNavigate();

  function handleSignOut() {
    logout();
    showSuccess("Signed out of StagePass.");
    navigate("/");
  }

  const linkClassName = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? "bg-ink text-paper"
        : "text-ink-muted hover:bg-paper-subtle hover:text-ink"
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-paper-border bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-ink">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-accent text-white">
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.5 6v.75m0 3v.75m0 3v.75m0 3V18M3.375 5.25h17.25c.621 0 1.125.504 1.125 1.125v3.026a2.999 2.999 0 010 5.198v3.026c0 .621-.504 1.125-1.125 1.125H3.375c-.621 0-1.125-.504-1.125-1.125v-3.026a2.999 2.999 0 010-5.198V6.375c0-.621.504-1.125 1.125-1.125z"
                />
              </svg>
            </span>
            <span>StagePass</span>
          </Link>

          <nav className="flex items-center gap-1.5" aria-label="Main navigation">
            <NavLink to="/" end className={linkClassName}>
              Live Events
            </NavLink>
            {user && (
              <NavLink to="/bookings" className={linkClassName}>
                My Bookings
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin/events" className={linkClassName}>
                Admin Console
              </NavLink>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <div className="hidden items-center gap-2 text-sm sm:flex">
                <span className="font-medium text-ink">{user.name}</span>
                {isAdmin && (
                  <span className="rounded border border-amber-300 bg-amber-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-amber-950">
                    ADMIN
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-md border border-paper-border bg-white px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-paper-subtle"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-md px-3 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:bg-paper-subtle hover:text-ink"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-md bg-accent px-3.5 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
              >
                Create account
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
