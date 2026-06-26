"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
  FC,
} from "react";
import { signOut } from "next-auth/react";
import type { IUser } from "@/lib/models/User";

// ============ TYPES ============

export interface AuthContextValue {
  user: IUser | null;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  isBuyer: boolean;
  isAgent: boolean;
  logout: () => Promise<void>;
  refetchUser: () => Promise<void>;
}

interface AuthProviderProps {
  children: ReactNode;
}

// ============ CONTEXT ============

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// ============ PROVIDER ============

export const AuthProvider: FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<IUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchUser();
  }, []); // Fetch once on mount

  const fetchUser = async (): Promise<void> => {
    try {
      setLoading(true);
      // Add cache-busting parameter and headers to ensure fresh auth state
      const res = await fetch(`/api/auth/me?t=${Date.now()}`, {
        credentials: "include", // Send cookies with the request
        headers: {
          "Cache-Control": "no-cache",
          "Pragma": "no-cache",
        },
      });

      if (res.ok) {
        const data: IUser = await res.json();
        setUser(data);
        setError(null);
      } else {
        setUser(null);
      }
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "Unknown error occurred";
      console.error("Auth fetch error:", err);
      setUser(null);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    try {
      // Execute all logout operations in parallel
      const logoutResults = await Promise.allSettled([
        // Clear custom auth token (traditional login)
        fetch("/api/auth/logout", {
          method: "POST",
          credentials: "include",
        }),
        // Sign out from NextAuth session (Google/OAuth)
        signOut({ redirect: false, callbackUrl: "/" }),
      ]);

      // Check if at least one logout method succeeded
      const anySuccess = logoutResults.some((result) => result.status === "fulfilled");

      if (!anySuccess) {
        // Log if both methods failed
        logoutResults.forEach((result, idx) => {
          if (result.status === "rejected") {
            console.error(
              `Logout method ${idx === 0 ? "(custom token)" : "(NextAuth)"} failed:`,
              result.reason
            );
          }
        });
      }

      // Clear user state for instant UI update
      // Do this AFTER logout attempts, not before
      setUser(null);
      setError(null);
    } catch (err) {
      console.error("Logout error:", err);
      // Always clear user state even if logout fails
      setUser(null);
      throw err; // Re-throw so calling code knows logout failed
    }
  };

  const value: AuthContextValue = {
    user,
    loading,
    error,
    isAuthenticated: !!user,
    isBuyer: user?.role === "buyer",
    isAgent: user?.role === "agent",
    logout,
    refetchUser: fetchUser,
  };

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
};

// ============ HOOK ============

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
