"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useState, FC, ReactNode, FormEvent, ChangeEvent } from "react";
import Link from "next/link";
import { Lock, Eye, EyeOff } from "lucide-react";

interface ResetPasswordResponse {
  error?: string;
  message?: string;
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  show,
  onToggleShow,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  show: boolean;
  onToggleShow: () => void;
}) {
  return (
    <div className="mb-4">
      <label htmlFor={id} className="block text-sm font-semibold text-gray-900 mb-2">
        {label}
      </label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-red-500">
          <Lock size={18} />
        </span>
        <input
          id={id}
          type={show ? "text" : "password"}
          required
          value={value}
          onChange={onChange}
          placeholder="Min. 8 chars, uppercase, lowercase, number"
          className="w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 transition"
        />
        <button
          type="button"
          onClick={onToggleShow}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}

const ResetPasswordClient: FC = (): ReactNode => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const emailFromQuery = searchParams.get("email") ?? "";
  const legacyToken = searchParams.get("token");

  const [email, setEmail] = useState<string>(emailFromQuery);
  const [otp, setOtp] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [confirm, setConfirm] = useState<string>("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");
  const [error, setError] = useState<string>("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }

    const verificationCode = otp.trim() || legacyToken || "";
    if (!verificationCode) {
      setError("Enter the 6-digit verification code from your email.");
      return;
    }

    if (!email.trim()) {
      setError("Email is required.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          otp: otp.trim() || undefined,
          token: legacyToken || undefined,
          password,
        }),
      });

      const data: ResetPasswordResponse = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Reset failed");
      }

      setMessage(data.message || "Password reset successful");

      setTimeout((): void => {
        router.push("/login");
      }, 1500);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "An error occurred";
      setError(errorMessage);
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

        <h2 className="text-xl font-semibold mb-2">
          Reset Password
        </h2>
        <p className="text-gray-500 mb-6">
          Enter the verification code from your email and choose a new password.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Email address
            </label>
            <input
              type="email"
              required
              className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-red-500"
              value={email}
              onChange={(e: ChangeEvent<HTMLInputElement>): void =>
                setEmail(e.target.value)
              }
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Verification code
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required={!legacyToken}
              placeholder="6-digit code"
              className="w-full border border-gray-300 rounded-lg px-4 py-3 tracking-widest focus:outline-none focus:ring-2 focus:ring-red-500"
              value={otp}
              onChange={(e: ChangeEvent<HTMLInputElement>): void =>
                setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
            />
          </div>

          <PasswordField
            id="new-password"
            label="New Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            show={showPassword}
            onToggleShow={() => setShowPassword((v) => !v)}
          />
          <p className="text-xs text-gray-600 -mt-2 mb-4">
            Must be 8+ characters with uppercase, lowercase, and numbers
          </p>

          <PasswordField
            id="confirm-password"
            label="Confirm Password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            show={showConfirm}
            onToggleShow={() => setShowConfirm((v) => !v)}
          />

          {error && (
            <p className="text-sm text-red-600 mb-4">
              {error}
            </p>
          )}

          {message && (
            <p className="text-sm text-green-600 mb-4">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 text-white py-3 rounded-md font-semibold hover:bg-red-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {loading ? "Resetting..." : "Reset password"}
          </button>
        </form>

        <div className="text-center mt-6 text-sm space-y-2">
          <p>
            <Link href="/forgot-password" className="text-red-600 hover:underline">
              Resend verification code
            </Link>
          </p>
          <p>
            <Link href="/login" className="text-red-600 hover:underline">
              Back to login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordClient;
