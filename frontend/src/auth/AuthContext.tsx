import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { fetchCurrentUser, loginWithEmail, registerAccount } from "../api/auth";
import { clearStoredToken, getStoredToken, saveStoredToken } from "../api/client";
import { User } from "../types";

interface AuthContextValue {
  user: User | null;
  isLoadingAuth: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const USER_STORAGE_KEY = "stagepass_auth_user";

function readCachedUser(): User | null {
  const rawUser = window.localStorage.getItem(USER_STORAGE_KEY);
  if (!rawUser) {
    return null;
  }
  try {
    return JSON.parse(rawUser) as User;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => readCachedUser());
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(() => Boolean(getStoredToken()));

  const saveSession = useCallback((token: string, nextUser: User) => {
    saveStoredToken(token);
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    clearStoredToken();
    window.localStorage.removeItem(USER_STORAGE_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    const existingToken = getStoredToken();
    if (!existingToken) {
      setIsLoadingAuth(false);
      return;
    }

    let isCancelled = false;
    fetchCurrentUser()
      .then((freshUser) => {
        if (!isCancelled) {
          window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(freshUser));
          setUser(freshUser);
        }
      })
      .catch(() => {
        if (!isCancelled) {
          logout();
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoadingAuth(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [logout]);

  const login = useCallback(
    async (email: string, password: string): Promise<User> => {
      const session = await loginWithEmail(email, password);
      saveSession(session.token, session.user);
      return session.user;
    },
    [saveSession],
  );

  const register = useCallback(
    async (name: string, email: string, password: string): Promise<User> => {
      const session = await registerAccount(name, email, password);
      saveSession(session.token, session.user);
      return session.user;
    },
    [saveSession],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoadingAuth,
        isAdmin: user?.role === "ADMIN",
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
