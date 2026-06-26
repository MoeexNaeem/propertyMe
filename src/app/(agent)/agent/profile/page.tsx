"use client";

import {
  Mail,
  Phone,
  Edit,
  Save,
  X,
  Camera,
  Upload,
  AlertCircle,
  CheckCircle2,
  Loader,
  ArrowLeft,
  Building2,
  Calendar,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect, useRef, ChangeEvent, FormEvent, MouseEvent, ReactNode } from "react";
import { apiRequest } from "@/lib/api";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

// ============ INTERFACES ============

interface ProfileImage {
  url: string;
  public_id: string;
}

interface ProfileData {
  _id: string;
  name: string;
  email: string;
  phone: string;
  designation: string;
  profileImage: ProfileImage | string;
  isVerified: boolean;
  createdAt: string;
}

interface FormData {
  name: string;
  phone: string;
  designation: string;
}

interface SubmitStatus {
  type: "success" | "error";
  message: string;
}

export default function AgentProfilePage(): ReactNode {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auth & UI States
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isUploadingImage, setIsUploadingImage] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");

  // Profile Data
  const [profileData, setProfileData] = useState<ProfileData>({
    _id: "",
    name: "",
    email: "",
    phone: "",
    designation: "Property Agent",
    profileImage: {
      url: "",
      public_id: "",
    },
    isVerified: false,
    createdAt: "",
  });

  // Form Data (for editing)
  const [formData, setFormData] = useState<FormData>({
    name: "",
    phone: "",
    designation: "Property Agent",
  });

  const [imagePreview, setImagePreview] = useState<string>("");
  const [newImageUrl, setNewImageUrl] = useState<string>("");
  const [newImagePublicId, setNewImagePublicId] = useState<string>("");

  // ============ UTILITIES ============

  // Format date helper - converts ISO string to readable date
  const formatDate = (dateString: string): string => {
    if (!dateString) return "Date unavailable";
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "Date unavailable";
      return date.toLocaleDateString("en-SG", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch (e) {
      console.error("Date format error:", e);
      return "Date unavailable";
    }
  };

  // ============ EFFECTS ============

  // Fetch user profile on mount
  useEffect((): void => {
    const checkAuthAndFetch = async (): Promise<void> => {
      try {
        const user = (await apiRequest("/api/auth/me", "GET")) as ProfileData & { role?: string };

        setIsAuthenticated(true);

        // Set profile data with all fields from API
        setProfileData({
          _id: user._id || "",
          name: user.name || "",
          email: user.email || "",
          phone: user.phone || "",
          designation: user.designation || "Property Agent",
          profileImage: user.profileImage || { url: "", public_id: "" },
          isVerified: user.isVerified || false,
          createdAt: user.createdAt || "",
        });

        // Set form data for editing
        setFormData({
          name: user.name || "",
          phone: user.phone || "",
          designation: user.designation || "Property Agent",
        });

        // Set image preview - handle both nested object and direct URL
        const imageUrl = typeof user.profileImage === "string" 
          ? user.profileImage 
          : (user.profileImage as { url?: string })?.url;
        if (imageUrl) {
          setImagePreview(imageUrl);
        }
      } catch (err) {
        console.error("Auth check error:", err);
        setIsAuthenticated(false);
        setTimeout(() => router.push("/login"), 1500);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuthAndFetch();
  }, [router]);

  // ============ HANDLERS ============

  const uploadFile = async (file: File): Promise<ProfileImage> => {
    // Route through the internal API endpoint which uses server-side
    // Bunny.net credentials — keeps storage keys off the client.
    const formDataObj = new FormData();
    formDataObj.append("file", file);
    formDataObj.append("folder", "sglanded/profiles");

    const response = await fetch("/api/upload", {
      method: "POST",
      body: formDataObj,
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({})) as { error?: string };
      throw new Error(errData.error ?? "Failed to upload image");
    }

    const data = await response.json() as { url: string; public_id: string };
    return {
      url: data.url,
      public_id: data.public_id,
    };
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");

    // Validate file type
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Only JPEG, PNG, and WebP images are allowed");
      return;
    }

    // Validate file size
    if (file.size > MAX_IMAGE_SIZE) {
      setError("Image must be less than 5MB");
      return;
    }

    try {
      setIsUploadingImage(true);

      // Create preview
      const reader = new FileReader();
      reader.onload = (event): void => {
        setImagePreview((event.target?.result as string) || "");
      };
      reader.readAsDataURL(file);

      // Upload to Bunny Storage
      const imageData = await uploadFile(file);
      setNewImageUrl(imageData.url);
      setNewImagePublicId(imageData.public_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload image");
      const fallbackUrl = typeof profileData.profileImage === "string"
        ? profileData.profileImage
        : profileData.profileImage?.url;
      setImagePreview(fallbackUrl || "");
    } finally {
      setIsUploadingImage(false);
    }
  };

  const removeProfileImage = (): void => {
    const currentImageUrl = typeof profileData.profileImage === "string"
      ? profileData.profileImage
      : profileData.profileImage?.url || "";
    setImagePreview(currentImageUrl);
    setNewImageUrl("");
    setNewImagePublicId("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleEditClick = (): void => {
    setIsEditing(true);
    setError("");
    setSuccess("");
  };

  const handleCancel = (): void => {
    setIsEditing(false);
    setFormData({
      name: profileData.name || "",
      phone: profileData.phone || "",
      designation: profileData.designation || "Property Agent",
    });
    const fallbackUrl = typeof profileData.profileImage === "string"
      ? profileData.profileImage
      : profileData.profileImage?.url;
    setImagePreview(fallbackUrl || "");
    setNewImageUrl("");
    setNewImagePublicId("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setError("");
    setSuccess("");
  };

  const handleSave = async (e: FormEvent<HTMLFormElement> | MouseEvent<HTMLButtonElement>): Promise<void> => {
    if (e) {
      e.preventDefault();
    }
    setError("");
    setSuccess("");

    // Validation
    if (!formData.name || !formData.phone) {
      setError("Name and phone are required");
      return;
    }

    if (formData.name.length < 2) {
      setError("Name must be at least 2 characters");
      return;
    }

    if (formData.phone.replace(/\D/g, "").length < 6) {
      setError("Please enter a valid phone number");
      return;
    }

    try {
      setIsSaving(true);

      const updatePayload = {
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        designation: formData.designation.trim() || "Property Agent",
      } as Record<string, string | ProfileImage>;

      // Only include profileImage if it's been updated
      if (newImageUrl && newImagePublicId) {
        updatePayload.profileImage = {
          url: newImageUrl,
          public_id: newImagePublicId,
        };
      }

      const updatedUser = (await apiRequest(
        "/api/agent/profile",
        "PUT",
        updatePayload
      )) as ProfileData;

      // Update profile data with response
      setProfileData({
        _id: updatedUser._id || profileData._id,
        name: updatedUser.name || "",
        email: updatedUser.email || profileData.email,
        phone: updatedUser.phone || "",
        designation: updatedUser.designation || "Property Agent",
        profileImage: updatedUser.profileImage || { url: "", public_id: "" },
        isVerified: updatedUser.isVerified || false,
        createdAt: updatedUser.createdAt || profileData.createdAt,
      });

      setFormData({
        name: updatedUser.name || "",
        phone: updatedUser.phone || "",
        designation: updatedUser.designation || "Property Agent",
      });

      const newImageUrlValue = typeof updatedUser.profileImage === "string"
        ? updatedUser.profileImage
        : (updatedUser.profileImage as { url?: string })?.url || "";
      setImagePreview(newImageUrlValue);
      setNewImageUrl("");
      setNewImagePublicId("");
      setSuccess("Profile updated successfully!");
      setIsEditing(false);

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  // ============ RENDER ============

  // Loading state
  if (isAuthenticated === null || isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <Loader
            size={40}
            className="animate-spin text-red-600 mx-auto mb-4"
            aria-hidden="true"
          />
          <p className="text-gray-600 font-medium">Loading profile...</p>
        </div>
      </div>
    );
  }

  // Not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <AlertCircle
            size={48}
            className="text-red-600 mx-auto mb-4"
            aria-hidden="true"
          />
          <p className="text-gray-600 font-medium mb-4">Not authenticated</p>
          <p className="text-gray-500 text-sm mb-6">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  // Get image URL - handle both nested object and direct string
  const displayImageUrl = imagePreview ||
    (typeof profileData.profileImage === "string"
      ? profileData.profileImage
      : profileData.profileImage?.url) ||
    null;

  return (
    <div className="min-h-screen bg-gray-50 py-1 sm:py-3 px-2 sm:px-3 lg:px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-2 sm:mb-3 flex items-center gap-4">
          <Link
            href="/agent/properties"
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg hover:bg-gray-100 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
            aria-label="Go back to properties"
          >
            <ArrowLeft size={20} className="text-gray-600" />
          </Link>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-black mb-1">
              My Profile
            </h1>
            <p className="text-xs sm:text-sm text-gray-600">
              View and manage your professional information
            </p>
          </div>
        </div>

        {/* Alert Messages */}
        {error && (
          <div
            className="mb-4 sm:mb-6 p-3 sm:p-4 bg-red-50 border border-red-200 rounded-lg sm:rounded-xl flex items-start gap-2 sm:gap-3"
            role="alert"
            aria-live="polite"
            aria-atomic="true"
          >
            <AlertCircle
              size={20}
              className="text-red-600 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-red-800 font-medium">{error}</p>
          </div>
        )}

        {success && (
          <div
            className="mb-4 sm:mb-6 p-3 sm:p-4 bg-green-50 border border-green-200 rounded-lg sm:rounded-xl flex items-start gap-2 sm:gap-3"
            role="alert"
            aria-live="polite"
            aria-atomic="true"
          >
            <CheckCircle2
              size={20}
              className="text-green-600 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-green-800 font-medium">{success}</p>
          </div>
        )}

        {/* Profile Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          {/* Cover Background */}
          <div
            className="h-1 sm:h-1 bg-gradient-to-r from-red-600 to-red-700"
            style={{
              backgroundImage:
                "linear-gradient(135deg, #E60023 0%, #B80020 100%)",
            }}
            role="img"
            aria-label="Profile cover background"
          />

          {/* Profile Content */}
          <div className="px-6 sm:px-8 pb-6 sm:pb-8">
            {/* Profile Header Section */}
            <div className="flex flex-col sm:flex-row sm:items-end gap-4 mt-2 sm:mt-4 mb:2 sm:mb-4">
              {/* Profile Avatar */}
              <div className="relative">
                {displayImageUrl ? (
                  <img
                    src={displayImageUrl}
                    alt={profileData.name}
                    className="w-24 h-24 rounded-full sm:w-32 sm:h-32 border-red-100 border-2 object-cover shadow-2xl"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-xl bg-gradient-to-br from-gray-200 to-gray-300 border-2 sm:border-4 border-white shadow-lg flex items-center justify-center">
                    <Mail
                      size={40}
                      className="text-gray-400"
                      aria-hidden="true"
                    />
                  </div>
                )}

                {isEditing && (
                  <label
                    className="absolute bottom-2 right-2 p-2.5 sm:p-3 bg-red-600 hover:bg-red-700 text-white rounded-full cursor-pointer transition-colors shadow-lg"
                    style={{ backgroundColor: "#E60023" }}
                    aria-label="Change profile image"
                  >
                    <Camera size={20} aria-hidden="true" />
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageUpload}
                      disabled={isUploadingImage}
                      className="hidden"
                      aria-label="Upload profile image file"
                    />
                  </label>
                )}
              </div>

              {/* Profile Info */}
              <div className="flex-1">
                {!isEditing ? (
                  <div>
                    <h2 className="text-lg sm:text-2xl font-bold text-black mb-1">
                      {profileData.name}
                    </h2>
                    <p className="text-gray-600 text-sm sm:text-base mb-3">
                      {profileData.designation}
                    </p>
                    <div
                      className="inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold"
                      style={{
                        backgroundColor: profileData.isVerified
                          ? "#D1FAE5"
                          : "#FEE2E2",
                        color: profileData.isVerified ? "#065F46" : "#991B1B",
                      }}
                    >
                      {profileData.isVerified ? (
                        <>
                          <CheckCircle2
                            size={16}
                            className="mr-2"
                            aria-hidden="true"
                          />
                          Verified Agent
                        </>
                      ) : (
                        <>
                          <AlertCircle
                            size={16}
                            className="mr-2"
                            aria-hidden="true"
                          />
                          Pending Verification
                        </>
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Form Section */}
            <form onSubmit={handleSave} className="space-y-4 sm:space-y-6">
              {/* Professional Information Section */}
              <section
                className="bg-gray-50 rounded-xl p-4 sm:p-6 border border-gray-200 border-l-4"
                style={{ borderLeftColor: "#E60023" }}
              >
                <h2 className="text-lg sm:text-xl font-bold text-black mb-4 sm:mb-6 flex items-center gap-2">
                  <Building2
                    size={20}
                    className="text-red-600 shrink-0"
                    aria-hidden="true"
                  />
                  Professional Information
                </h2>

                <div className="space-y-4">
                  {/* Full Name */}
                  <div>
                    <label
                      htmlFor="name"
                      className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2"
                    >
                      Full Name <span className="text-red-600">*</span>
                    </label>
                    {!isEditing ? (
                      <div className="p-4 bg-white border border-gray-200 rounded-lg">
                        <p className="font-medium text-gray-900">
                          {profileData.name}
                        </p>
                      </div>
                    ) : (
                      <input
                        id="name"
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        placeholder="Enter your full name"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 transition"
                        required
                        aria-required="true"
                        maxLength={100}
                      />
                    )}
                  </div>

                  {/* Designation */}
                  <div>
                    <label
                      htmlFor="designation"
                      className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2"
                    >
                      Designation
                    </label>
                    {!isEditing ? (
                      <div className="p-4 bg-white border border-gray-200 rounded-lg">
                        <p className="text-gray-700 font-medium">
                          {profileData.designation}
                        </p>
                      </div>
                    ) : (
                      <input
                        id="designation"
                        type="text"
                        name="designation"
                        value={formData.designation}
                        onChange={handleInputChange}
                        placeholder="e.g., Senior Property Agent"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 transition"
                        maxLength={100}
                      />
                    )}
                  </div>
                </div>
              </section>

              {/* Contact Information Section */}
              <section
                className="bg-gray-50 rounded-xl p-4 sm:p-6 border border-gray-200 border-l-4"
                style={{ borderLeftColor: "#E60023" }}
              >
                <h2 className="text-lg sm:text-xl font-bold text-black mb-4 sm:mb-6 flex items-center gap-2">
                  <Mail
                    size={20}
                    className="text-red-600 shrink-0"
                    aria-hidden="true"
                  />
                  Contact Information
                </h2>

                <div className="space-y-4">
                  {/* Email (Read-only) */}
                  <div>
                    <label
                      htmlFor="email"
                      className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2"
                    >
                      Email Address
                    </label>
                    <div className="flex items-center gap-3 p-4 bg-white border border-gray-200 rounded-lg">
                      <Mail
                        size={20}
                        className="text-gray-400 shrink-0"
                        aria-hidden="true"
                      />
                      <p className="font-medium text-gray-900 break-all">
                        {profileData.email}
                      </p>
                    </div>
                  </div>

                  {/* Phone Number */}
                  <div>
                    <label
                      htmlFor="phone"
                      className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2"
                    >
                      Phone Number <span className="text-red-600">*</span>
                    </label>
                    {!isEditing ? (
                      <div className="flex items-center gap-3 p-4 bg-white border border-gray-200 rounded-lg">
                        <Phone
                          size={20}
                          className="text-gray-400 shrink-0"
                          aria-hidden="true"
                        />
                        <p className="font-medium text-gray-900">
                          {profileData.phone || "Not provided"}
                        </p>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3 p-4 bg-white border border-gray-300 rounded-lg focus-within:ring-2 focus-within:ring-red-500 focus-within:border-red-500 transition">
                        <Phone
                          size={20}
                          className="text-gray-400 shrink-0"
                          aria-hidden="true"
                        />
                        <input
                          id="phone"
                          type="tel"
                          name="phone"
                          value={formData.phone}
                          onChange={handleInputChange}
                          placeholder="e.g., 98765432"
                          className="flex-1 bg-transparent focus:outline-none text-gray-900"
                          required
                          aria-required="true"
                          maxLength={20}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </section>

              {/* Profile Picture Section (Edit Mode Only) */}
              {isEditing && (
                <section
                  className="bg-blue-50 rounded-xl p-4 sm:p-6 border border-blue-200 border-l-4"
                  style={{ borderLeftColor: "#3B82F6" }}
                >
                  <h2 className="text-lg sm:text-xl font-bold text-blue-900 mb-4 sm:mb-6 flex items-center gap-2">
                    <Camera size={24} className="shrink-0" aria-hidden="true" />
                    Profile Picture
                  </h2>

                  {imagePreview && (newImageUrl || displayImageUrl) ? (
                    <div className="relative w-32 h-32 rounded-xl overflow-hidden border-2 border-blue-200 bg-gray-100 mx-auto">
                      <img
                        src={imagePreview}
                        alt="Profile preview"
                        className="w-full h-full object-cover"
                      />
                      {newImageUrl && (
                        <button
                          type="button"
                          onClick={removeProfileImage}
                          disabled={isUploadingImage}
                          className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1.5 hover:bg-red-700 transition disabled:opacity-50"
                          style={{ backgroundColor: "#E60023" }}
                          aria-label="Remove profile image"
                        >
                          <X size={16} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center w-full p-8 border-2 border-dashed border-blue-300 rounded-xl cursor-pointer hover:border-blue-600 hover:bg-blue-100 transition focus-within:ring-2 focus-within:ring-blue-500">
                      <Upload
                        size={32}
                        className="text-blue-400 mb-3"
                        aria-hidden="true"
                      />
                      <p className="text-sm font-semibold text-blue-900 text-center">
                        Click to upload profile picture
                      </p>
                      <p className="text-xs text-blue-600 mt-2">
                        JPEG, PNG, WebP (Max 5MB)
                      </p>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleImageUpload}
                        disabled={isUploadingImage}
                        className="hidden"
                        aria-label="Upload profile image file"
                      />
                    </label>
                  )}

                  {isUploadingImage && (
                    <div className="mt-4 flex items-center justify-center gap-2 text-blue-600">
                      <Loader
                        size={18}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                      <span className="text-sm font-medium">
                        Uploading image...
                      </span>
                    </div>
                  )}
                </section>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                {!isEditing ? (
                  <button
                    type="button"
                    onClick={handleEditClick}
                    className="flex-1 flex items-center justify-center gap-2 px-6 py-3 sm:py-4 text-white rounded-xl font-bold text-lg transition shadow-sm hover:shadow-md"
                    style={{ backgroundColor: "#E60023" }}
                    aria-label="Edit profile"
                  >
                    <Edit size={20} aria-hidden="true" />
                    <span>Edit Profile</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={isSaving || isUploadingImage}
                      className="flex-1 px-6 py-3 sm:py-4 border-2 border-gray-300 text-gray-900 rounded-xl font-bold text-lg hover:bg-gray-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
                      aria-label="Cancel editing"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSaving || isUploadingImage}
                      className="flex-1 flex items-center justify-center gap-2 px-6 py-3 sm:py-4 text-white rounded-xl font-bold text-lg transition shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{
                        backgroundColor:
                          isSaving || isUploadingImage ? undefined : "#E60023",
                      }}
                      aria-label="Save profile changes"
                    >
                      {isSaving ? (
                        <>
                          <Loader
                            size={20}
                            className="animate-spin"
                            aria-hidden="true"
                          />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <Save size={20} aria-hidden="true" />
                          <span>Save Changes</span>
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            </form>

            {/* Account Info Footer */}
            {!isEditing && (
              <div className="mt-8 pt-6 border-t border-gray-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 text-sm">
                  <div className="flex items-center gap-3">
                    <Calendar
                      size={20}
                      className="text-gray-400 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-gray-600">Member Since</p>
                      <p className="font-semibold text-gray-900">
                        {formatDate(profileData.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Building2
                      size={20}
                      className="text-gray-400 shrink-0 mt-px"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-gray-600">Account Status</p>
                      <p className="font-semibold text-gray-900">
                        {profileData.isVerified ? (
                          <span className="text-green-600">
                            Active & Verified
                          </span>
                        ) : (
                          <span className="text-yellow-600">
                            Pending Verification
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
