"use client";

import {
  Mail,
  Lock,
  User,
  ArrowRight,
  ShieldCheck,
  Users,
  Home,
  Filter,
  Phone,
  Upload,
  X,
  AlertCircle,
  CheckCircle2,
  Loader,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useRef, ChangeEvent, FormEvent, ReactNode, useEffect, Suspense } from "react";

// ============ TYPES & INTERFACES ============

const MAX_IMAGE_SIZE: number = 5 * 1024 * 1024; // 5MB
const ALLOWED_IMAGE_TYPES: readonly string[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

interface BuyerSignupFormData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
  ceaRegistrationNumber: string;
  designation: string;
  profileImage: string;
}

interface SignupResponse {
  message?: string;
  error?: string;
  details?: string[];
  fieldErrors?: Record<string, string>;
}

interface FormInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  icon: ReactNode;
}

type UserType = "buyer" | "agent";

// ============ COMPONENT ============

export default function SignupPage(): ReactNode {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center"><div className="w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full animate-spin" /></div>}>
      <SignupForm />
    </Suspense>
  );
}

function SignupForm(): ReactNode {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [userType, setUserType] = useState<UserType>("buyer");
  // Plan pre-selection: captured from URL param (?plan=standard|pro)
  const [pendingPlan, setPendingPlan] = useState<string | null>(null);

  useEffect(() => {
    const roleParam = searchParams.get("role");
    const planParam = searchParams.get("plan");
    if (roleParam === "agent") setUserType("agent");
    if (planParam === "standard" || planParam === "pro") {
      setPendingPlan(planParam);
    }
  }, [searchParams]);

  const [form, setForm] = useState<BuyerSignupFormData>({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    ceaRegistrationNumber: "",
    designation: "Property Agent",
    profileImage: "",
  });

  const [profileImagePreview, setProfileImagePreview] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [isUploadingImage, setIsUploadingImage] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);

  const handleChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const { name, value } = e.target;
    setForm(
      (prev: BuyerSignupFormData): BuyerSignupFormData => ({
        ...prev,
        [name]: value,
      }),
    );
  };

  const handleImageUpload = async (
    e: ChangeEvent<HTMLInputElement>,
  ): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Only JPEG, PNG, and WebP images are allowed");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Image must be less than 5MB");
      return;
    }

    try {
      setIsUploadingImage(true);

      const reader = new FileReader();
      reader.onload = (event: ProgressEvent<FileReader>): void => {
        const result = event.target?.result;
        if (typeof result === "string") {
          setProfileImagePreview(result);
          setForm(
            (prev: BuyerSignupFormData): BuyerSignupFormData => ({
              ...prev,
              profileImage: result,
            }),
          );
        }
      };
      reader.readAsDataURL(file);
    } catch (err: unknown) {
      console.error("Image upload error:", err);
      setError("Failed to upload image");
      setProfileImagePreview("");
    } finally {
      setIsUploadingImage(false);
    }
  };

  const removeProfileImage = (): void => {
    setForm(
      (prev: BuyerSignupFormData): BuyerSignupFormData => ({
        ...prev,
        profileImage: "",
      }),
    );
    setProfileImagePreview("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const endpoint: string =
      userType === "buyer" ? "/api/buyer/signup" : "/api/agent/signup";

    const payload =
      userType === "buyer"
        ? {
            name: form.name,
            email: form.email,
            password: form.password,
            confirmPassword: form.confirmPassword,
          }
        : {
            name: form.name,
            email: form.email,
            password: form.password,
            confirmPassword: form.confirmPassword,
            phone: form.phone,
            ceaRegistrationNumber: form.ceaRegistrationNumber,
            designation: form.designation,
            profileImage: form.profileImage,
          };

    try {
      setLoading(true);

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as SignupResponse;

      if (!res.ok) {
        setError(
          data.error || data.details?.[0] || "Signup failed",
        );
        console.log("Signup validation errors:", data.fieldErrors || data.details);
        return;
      }

      setSuccess(data.message || "Account created successfully!");

      if (userType === "buyer") {
        // Auto-login then hard-redirect so AuthContext re-initialises from the fresh cookie
        try {
          const loginRes = await fetch("/api/buyer/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: form.email, password: form.password }),
          });
          if (loginRes.ok) {
            // Hard redirect — forces full page reload so AuthContext picks up the new session
            window.location.href = "/buyer/profile?welcome=true";
            return;
          }
        } catch {
          // Fall through to login page if auto-login fails
        }
        setTimeout((): void => {
          router.push("/login");
        }, 1500);
        return;
      }

      if (userType === "agent" && (pendingPlan === "standard" || pendingPlan === "pro")) {
        // Seamless flow: agent signed up from a pricing CTA → go straight to Stripe checkout
        try {
          const loginRes = await fetch("/api/agent/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: form.email, password: form.password }),
          });
          if (loginRes.ok) {
            const checkoutRes = await fetch("/api/stripe/create-checkout", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ plan: pendingPlan }),
            });
            const checkoutData = (await checkoutRes.json()) as { url?: string };
            if (checkoutData.url) {
              window.location.href = checkoutData.url;
              return;
            }
          }
        } catch {
          // Fall through to normal redirect if checkout initiation fails
        }
        router.push("/agent/billing");
        return;
      }

      setTimeout((): void => {
        router.push("/login");
      }, 2000);
    } catch (err: unknown) {
      console.error("Signup error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to create account",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-2 bg-white rounded-2xl shadow-xl overflow-hidden">
        {/* LEFT – FORM */}
        <div className="p-8 sm:p-12">
          <div className="mb-10">
            <h2 className="text-xl sm:text-2xl font-bold tracking-wide text-gray-900">
              SG<span className="text-red-600">Landed</span>
            </h2>
            <p className="text-gray-900 text-sm">
              Create your account to get started
            </p>
          </div>

          <h2 className="text-2xl sm:text-3xl font-bold mb-2 text-gray-900">
            Create Account
          </h2>
          <p className="text-gray-900 mb-8">
            Sign up as a {userType} to get started
          </p>

          {/* User Type Toggle */}
          <div className="mb-8 flex gap-3">
            <button
              onClick={(): void => setUserType("buyer")}
              className={`flex-1 py-2.5 px-4 rounded-lg font-semibold transition ${
                userType === "buyer"
                  ? "bg-red-600 text-white"
                  : "bg-gray-100 text-gray-900 hover:bg-gray-200"
              }`}
            >
              Home Buyer
            </button>
            <button
              onClick={(): void => setUserType("agent")}
              className={`flex-1 py-2.5 px-4 rounded-lg font-semibold transition ${
                userType === "agent"
                  ? "bg-red-600 text-white"
                  : "bg-gray-100 text-gray-900 hover:bg-gray-200"
              }`}
            >
              Agent
            </button>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            {/* Profile Image Upload - Agent Only */}
            {userType === "agent" && (
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Profile Image
                </label>
                <div className="relative">
                  {profileImagePreview ? (
                    <div className="relative w-24 h-24 rounded-xl overflow-hidden border-2 border-gray-200 bg-gray-100">
                      <img
                        src={profileImagePreview}
                        alt="Profile preview"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={removeProfileImage}
                        disabled={isUploadingImage}
                        className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 hover:bg-red-700 transition disabled:opacity-50"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <label className="flex items-center justify-center w-24 h-24 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-red-600 hover:bg-red-50 transition">
                      <div className="text-center">
                        <Upload
                          size={20}
                          className="mx-auto text-gray-400"
                        />
                        <span className="text-xs text-gray-900 mt-1">
                          Upload
                        </span>
                      </div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleImageUpload}
                        disabled={isUploadingImage}
                        className="hidden"
                        aria-label="Upload profile image"
                      />
                    </label>
                  )}
                </div>
                <p className="text-xs text-gray-900 mt-2">
                  JPEG, PNG, WebP (Max 5MB)
                </p>
              </div>
            )}

            {/* Full Name */}
            <div>
              <label
                htmlFor="name"
                className="block text-sm font-semibold text-gray-900 mb-2"
              >
                Full Name{" "}
                <span className="text-red-600" aria-label="required">
                  *
                </span>
              </label>
              <FormInput
                icon={<User size={18} />}
                placeholder="e.g., John Doe"
                name="name"
                id="name"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-semibold text-gray-900 mb-2"
              >
                Email Address{" "}
                <span className="text-red-600" aria-label="required">
                  *
                </span>
              </label>
              <FormInput
                icon={<Mail size={18} />}
                placeholder="e.g., john@example.com"
                name="email"
                id="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>

            {/* Agent-Only Fields */}
            {userType === "agent" && (
              <>
                <div>
                  <label
                    htmlFor="phone"
                    className="block text-sm font-semibold text-gray-900 mb-2"
                  >
                    Phone Number{" "}
                    <span className="text-red-600" aria-label="required">
                      *
                    </span>
                  </label>
                  <FormInput
                    icon={<Phone size={18} />}
                    placeholder="e.g., 98765432"
                    type="tel"
                    name="phone"
                    id="phone"
                    value={form.phone}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="ceaRegistrationNumber"
                    className="block text-sm font-semibold text-gray-900 mb-2"
                  >
                    CEA Registration Number{" "}
                    <span className="text-red-600" aria-label="required">
                      *
                    </span>
                  </label>
                  <FormInput
                    icon={<ShieldCheck size={18} />}
                    placeholder="e.g., R123456Z"
                    name="ceaRegistrationNumber"
                    id="ceaRegistrationNumber"
                    value={form.ceaRegistrationNumber}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="designation"
                    className="block text-sm font-semibold text-gray-900 mb-2"
                  >
                    Designation
                  </label>
                  <input
                    id="designation"
                    type="text"
                    name="designation"
                    value={form.designation}
                    onChange={handleChange}
                    placeholder="e.g., Property Agent"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 text-gray-900 placeholder-gray-500"
                  />
                </div>
              </>
            )}

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-semibold text-gray-900 mb-2"
              >
                Password{" "}
                <span className="text-red-600" aria-label="required">
                  *
                </span>
              </label>
              <FormInput
                icon={<Lock size={18} />}
                placeholder="Min. 8 chars, uppercase, lowercase, number"
                type={showPassword ? "text" : "password"}
                name="password"
                id="password"
                value={form.password}
                onChange={handleChange}
                required
              />
              <p className="text-xs text-gray-900 mt-1">
                Must be 8+ characters with uppercase, lowercase, and numbers
              </p>
            </div>

            {/* Confirm Password */}
            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-semibold text-gray-900 mb-2"
              >
                Confirm Password{" "}
                <span className="text-red-600" aria-label="required">
                  *
                </span>
              </label>
              <FormInput
                icon={<Lock size={18} />}
                placeholder="Re-enter your password"
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                id="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
                required
              />
            </div>

            {/* Error Alert */}
            {error && (
              <div
                className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg"
                role="alert"
              >
                <AlertCircle
                  size={20}
                  className="text-red-600 shrink-0 mt-0.5"
                />
                <p className="text-red-800 text-sm font-medium">{error}</p>
              </div>
            )}

            {/* Success Alert */}
            {success && (
              <div
                className="flex items-start gap-3 p-4 bg-green-50 border border-green-200 rounded-lg"
                role="alert"
              >
                <CheckCircle2
                  size={20}
                  className="text-green-600 shrink-0 mt-0.5"
                />
                <p className="text-green-800 text-sm font-medium">
                  {success}
                </p>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || isUploadingImage}
              className="w-full bg-red-600 hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition"
            >
              {loading ? (
                <>
                  <Loader
                    size={18}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <p className="text-sm text-gray-900 mt-6 text-center">
            Already have an account?{" "}
            <Link
              href="/login"
              className="text-red-600 font-medium hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>

        {/* RIGHT PANEL */}
        <div className="hidden lg:flex flex-col justify-center items-center bg-gray-50 border-l border-gray-200 px-12 py-12 text-gray-900">
          <div className="max-w-md text-center">
            <img
              src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=500&h=500"
              alt="Luxury Property"
              className="rounded-2xl shadow-2xl mb-8 w-full"
              loading="lazy"
            />

            <h2 className="text-3xl font-bold mb-8 text-gray-900">
              Why Choose SG Landed
            </h2>

            <div className="space-y-4 text-sm font-medium text-gray-900">
              <div className="flex items-center gap-3 justify-center">
                <ShieldCheck size={18} className="text-red-600 shrink-0" aria-hidden />
                <span>Verified Listings</span>
              </div>
              <div className="flex items-center gap-3 justify-center">
                <Users size={18} className="text-red-600 shrink-0" aria-hidden />
                <span>Trusted Agents</span>
              </div>
              <div className="flex items-center gap-3 justify-center">
                <Home size={18} className="text-red-600 shrink-0" aria-hidden />
                <span>Exclusive Landed Homes</span>
              </div>
              <div className="flex items-center gap-3 justify-center">
                <Filter size={18} className="text-red-600 shrink-0" aria-hidden />
                <span>Easy Filtering &amp; Search</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============ FORM INPUT COMPONENT ============

function FormInput({
  icon,
  ...props
}: FormInputProps): ReactNode {
  return (
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
        {icon}
      </span>
      <input
        {...props}
        className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 transition"
      />
    </div>
  );
}
