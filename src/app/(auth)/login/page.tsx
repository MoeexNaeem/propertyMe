"use client";

import { useState, useCallback, Suspense, ChangeEvent, FormEvent, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useAuth } from "@/contexts/AuthContext";
import Link from "next/link";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader,
  Search,
  ShieldCheck,
  Headset,
} from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { LoginErrorHandler } from "@/components/LoginErrorHandler";

// ============ TYPES & INTERFACES ============

interface LoginFormData {
  email: string;
  password: string;
  rememberMe: boolean;
}

interface AuthResponse {
  token?: string;
  user?: {
    id: string;
    role: string;
    email: string;
  };
  error?: string;
  message?: string;
}

type UserType = "buyer" | "agent";

// ============ COMPONENT ============

export default function LoginPage(): ReactNode {
  const router = useRouter();
  const { refetchUser } = useAuth();

  const [userType, setUserType] = useState<UserType>("buyer");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [googleLoading, setGoogleLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const [form, setForm] = useState<LoginFormData>({
    email: "",
    password: "",
    rememberMe: false,
  });

  const handleSetError = useCallback((errorMsg: string): void => {
    setError(errorMsg);
  }, []);

  const handleChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const { name, value, type, checked } = e.target;
    setForm(
      (prev: LoginFormData): LoginFormData => ({
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      }),
    );
    setError("");
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setError("");

    if (!form.email || !form.password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const endpoint: string =
        userType === "buyer" ? "/api/buyer/login" : "/api/agent/login";

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email,
          password: form.password,
          rememberMe: form.rememberMe,
        }),
      });

      const data = (await res.json()) as AuthResponse;

      if (!res.ok) {
        setError(data.error || "Login failed. Please check your credentials.");
        return;
      }

      // Store token if provided
      if (data.token) {
        localStorage.setItem("authToken", data.token);
      }

      // Refresh auth state so Navbar updates immediately
      await refetchUser();

      // Redirect based on user type
      if (userType === "buyer") {
        router.push("/");
      } else {
        router.push("/agent/profile");
      }
    } catch (err: unknown) {
      console.error("Login error:", err);
      setError("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async (): Promise<void> => {
    setError("");
    setGoogleLoading(true);

    try {
      // Store user type in localStorage so we can use it after OAuth callback
      localStorage.setItem("googleSignInUserType", userType);

      // Determine redirect URL based on user type
      const redirectUrl: string =
        userType === "buyer" ? "/" : "/agent/profile";

      // Use NextAuth's signIn function
      const result = await signIn("google", {
        redirect: false,
        callbackUrl: redirectUrl,
      });

      if (result?.error) {
        console.error("NextAuth signIn error:", result.error);
        setError(result.error || "Google sign-in failed. Please try again.");
        setGoogleLoading(false);
        return;
      }

      if (result?.ok) {
        await refetchUser();
        router.push(redirectUrl);
      }
    } catch (err: unknown) {
      console.error("Google sign-in error:", err);
      setError("Google sign-in failed. Please try again.");
      setGoogleLoading(false);
    }
  };

  return (
    <>
      <Suspense fallback={null}>
        <LoginErrorHandler onError={handleSetError} />
      </Suspense>
      
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center p-4 sm:p-8 font-sans">
        <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-5 bg-white rounded-[2rem] shadow-2xl overflow-hidden border border-gray-100">
          
          {/* LEFT – LOGIN FORM */}
          <div className="lg:col-span-3 p-8 sm:p-12 lg:p-16 flex flex-col justify-center">
            
            {/* Header */}
            <div className="mb-10 flex items-center justify-between">
              <h2 className="text-2xl font-bold tracking-tight text-gray-900">
                SG<span className="text-[#E4000A]">Landed</span>
              </h2>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3 leading-tight">
              Welcome back
            </h1>
            <p className="text-base text-gray-500 mb-10">
              Sign in to your account to continue accessing your dashboard.
            </p>

            {/* User Type Toggle */}
            <div className="mb-10 flex gap-2 p-1.5 bg-gray-100/80 rounded-2xl">
              {(["buyer", "agent"] as const).map((type: UserType) => (
                <button
                  key={type}
                  onClick={(): void => setUserType(type)}
                  className={`flex-1 py-3 px-4 rounded-xl text-sm font-semibold capitalize transition-all duration-300 ${
                    userType === type
                      ? "bg-white shadow-sm text-[#E4000A]"
                      : "text-gray-500 hover:text-gray-900 hover:bg-gray-200/50"
                  }`}
                >
                  {type === "buyer" ? "Home Buyer" : "Real Estate Agent"}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              
              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-semibold text-gray-700 mb-2"
                >
                  Email Address
                </label>
                <div className="relative group">
                  <Mail
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#E4000A] transition-colors"
                  />
                  <input
                    id="email"
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="john@example.com"
                    className="w-full pl-11 pr-5 py-3.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#E4000A]/20 focus:border-[#E4000A] transition-all shadow-sm"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-semibold text-gray-700 mb-2"
                >
                  Password
                </label>
                <div className="relative group">
                  <Lock
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#E4000A] transition-colors"
                  />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    className="w-full pl-11 pr-12 py-3.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#E4000A]/20 focus:border-[#E4000A] transition-all shadow-sm"
                    required
                  />
                  <button
                    type="button"
                    onClick={(): void =>
                      setShowPassword((prev: boolean): boolean => !prev)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors focus:outline-none"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* Remember & Forgot */}
              <div className="flex justify-between items-center text-sm">
                <label className="flex items-center gap-2.5 cursor-pointer group">
                  <div className="relative flex items-center justify-center">
                    <input
                      type="checkbox"
                      name="rememberMe"
                      checked={form.rememberMe}
                      onChange={handleChange}
                      className="peer appearance-none w-5 h-5 border-2 border-gray-200 rounded-md checked:bg-[#E4000A] checked:border-[#E4000A] transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#E4000A]/20 focus:ring-offset-1"
                    />
                    <svg
                      className="absolute w-3 h-3 text-white opacity-0 peer-checked:opacity-100 pointer-events-none transition-opacity"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="3"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span className="text-gray-600 font-medium group-hover:text-gray-900 transition-colors">
                    Remember me for 30 days
                  </span>
                </label>

                <Link
                  href="/forgot-password"
                  className="text-[#E4000A] hover:text-[#c90009] font-semibold transition-colors"
                >
                  Forgot password?
                </Link>
              </div>

              {/* Error Alert */}
              {error && (
                <div
                  className="flex items-start gap-3 p-4 bg-red-50 border border-red-100 rounded-2xl"
                  role="alert"
                >
                  <AlertCircle
                    size={20}
                    className="text-red-500 shrink-0 mt-0.5"
                  />
                  <div>
                    <p className="text-sm font-semibold text-red-900">Sign in failed</p>
                    <p className="text-sm text-red-700 mt-0.5">{error}</p>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#E4000A] hover:bg-[#c90009] disabled:bg-gray-200 disabled:text-gray-400 text-white py-4 rounded-2xl text-base font-semibold shadow-md hover:shadow-lg flex items-center justify-center gap-2 transition-all duration-300 mt-2"
              >
                {loading ? (
                  <>
                    <Loader
                      size={18}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Sign In</span>
                )}
              </button>

              {/* Divider */}
              <div className="flex items-center gap-3 py-2">
                <span className="flex-1 h-px bg-gray-200" />
                <span className="text-sm font-medium text-gray-400">or</span>
                <span className="flex-1 h-px bg-gray-200" />
              </div>

              {/* Google Sign-In */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleLoading}
                className="w-full border border-gray-200 hover:bg-gray-50 disabled:bg-gray-50 disabled:text-gray-400 text-gray-700 py-4 rounded-2xl text-base font-semibold flex items-center justify-center gap-3 shadow-sm transition-all duration-300"
              >
                {googleLoading ? (
                  <>
                    <Loader
                      size={18}
                      className="animate-spin text-gray-400"
                      aria-hidden="true"
                    />
                    <span>Connecting to Google...</span>
                  </>
                ) : (
                  <>
                    <FcGoogle className="w-5 h-5" />
                    <span>Sign in with Google</span>
                  </>
                )}
              </button>
            </form>

            {/* Signup Link */}
            <p className="text-sm text-gray-500 mt-8 text-center font-medium">
              Don't have an account?{" "}
              <Link
                href="/signup"
                className="text-[#E4000A] font-semibold hover:text-[#c90009] transition-colors"
              >
                Create an account
              </Link>
            </p>
          </div>

          {/* RIGHT PANEL – BRAND SECTION */}
          <div className="hidden lg:flex lg:col-span-2 flex-col justify-center bg-gradient-to-br from-red-50 to-gray-50 p-12 relative border-l border-gray-100">
            <div className="relative w-full h-72 rounded-3xl overflow-hidden shadow-lg mb-10">
              <img
                src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&h=400"
                alt="Luxury Property"
                className="object-cover w-full h-full"
                loading="lazy"
              />
            </div>

            <h2 className="text-3xl font-bold text-gray-900 mb-4 tracking-tight leading-tight">
              {userType === "buyer"
                ? "Welcome back to your property search."
                : "Manage your portfolio with ease."}
            </h2>

            <p className="text-base text-gray-600 mb-10 leading-relaxed">
              {userType === "buyer"
                ? "Pick up right where you left. Save favorite listings, track market trends, and contact verified agents."
                : "Log in to track your leads, update your premium listings, and connect with motivated buyers."}
            </p>

            <div className="space-y-4">
              <div className="flex items-center gap-4 bg-white p-4 rounded-2xl shadow-sm border border-gray-100 transition-transform hover:-translate-y-1">
                <div className="p-3 bg-red-50 rounded-xl">
                  <Search size={20} className="text-[#E4000A]" />
                </div>
                <span className="text-base font-semibold text-gray-800">
                  {userType === "buyer"
                    ? "Resume your property search"
                    : "Access your dashboard analytics"}
                </span>
              </div>
              <div className="flex items-center gap-4 bg-white p-4 rounded-2xl shadow-sm border border-gray-100 transition-transform hover:-translate-y-1">
                <div className="p-3 bg-red-50 rounded-xl">
                  <ShieldCheck size={20} className="text-[#E4000A]" />
                </div>
                <span className="text-base font-semibold text-gray-800">
                  {userType === "buyer"
                    ? "Secure and verified communications"
                    : "Update your professional profile"}
                </span>
              </div>
              <div className="flex items-center gap-4 bg-white p-4 rounded-2xl shadow-sm border border-gray-100 transition-transform hover:-translate-y-1">
                <div className="p-3 bg-red-50 rounded-xl">
                  <Headset size={20} className="text-[#E4000A]" />
                </div>
                <span className="text-base font-semibold text-gray-800">
                  24/7 dedicated support
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}