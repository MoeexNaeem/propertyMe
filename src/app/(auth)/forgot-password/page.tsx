"use client";

import { useState, ChangeEvent, FormEvent, ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface ForgotPasswordResponse {
  message?: string;
  error?: string;
}

export default function ForgotPasswordPage(): ReactNode {
  const router = useRouter();
  const [email, setEmail] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");
  const [error, setError] = useState<string>("");

  const handleSubmit = async (
    e: FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const data = (await res.json()) as ForgotPasswordResponse;

      if (!res.ok) {
        setError(data.error || "Unable to send verification code.");
        return;
      }

      setMessage(
        data.message ||
          "If an account exists for that email, a verification code has been sent.",
      );

      setTimeout((): void => {
        router.push(
          `/reset-password?email=${encodeURIComponent(email.trim())}`,
        );
      }, 1500);
    } catch (err: unknown) {
      console.error("Forgot password error:", err);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-md bg-white p-8 rounded-lg shadow">
        <h1 className="text-2xl font-bold mb-2">
          <span className="text-black">SG</span>
          <span className="text-red-600">Landed</span>
        </h1>

        <h2 className="text-xl font-semibold mb-2">Forgot Password</h2>
        <p className="text-gray-500 mb-6">
          Enter your email and we&apos;ll send you a 6-digit verification code.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm mb-1">Email address</label>
            <input
              type="email"
              required
              placeholder="Enter your email"
              className="w-full border rounded-md px-4 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
              value={email}
              onChange={(e: ChangeEvent<HTMLInputElement>): void =>
                setEmail(e.target.value)
              }
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 mb-4">{error}</p>
          )}

          {message && (
            <p className="text-sm text-green-600 mb-4">{message}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 text-white py-3 rounded-md font-semibold hover:bg-red-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {loading ? "Sending..." : "Send verification code"}
          </button>
        </form>

        <div className="text-center mt-6 text-sm">
          <Link
            href="/login"
            className="text-red-600 hover:underline"
          >
            Back to login
          </Link>
        </div>
      </div>
    </div>
  );
}
