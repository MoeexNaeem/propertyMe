"use client";

import { useEffect, FC, ReactNode } from "react";
import { useRouter } from "next/navigation";

interface AuthUser {
  role: string;
}

const AuthRedirectPage: FC = (): ReactNode => {
  const router = useRouter();

  useEffect((): void => {
    (async (): Promise<void> => {
      try {
        const res = await fetch("/api/auth/me");
        if (!res.ok) {
          router.push("/login");
          return;
        }

        const user: AuthUser = await res.json();
        if (user.role === "agent") {
          router.push("/agent/properties");
        } else {
          router.push("/");
        }
      } catch (err) {
        console.error("Auth redirect error:", err);
        router.push("/login");
      }
    })();
  }, [router]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <svg
          className="animate-spin h-12 w-12 text-red-600 mx-auto mb-4"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          ></circle>
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          ></path>
        </svg>
        <p className="text-gray-600 font-medium">Redirecting...</p>
      </div>
    </div>
  );
};

export default AuthRedirectPage;
