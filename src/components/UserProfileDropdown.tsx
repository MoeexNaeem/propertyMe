"use client";

import { useRef, useEffect, useState, FC, ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { LogOut, Heart, LayoutDashboard, ChevronDown, Settings, Search, User } from "lucide-react";

interface UserProfileImage {
  url?: string;
}

interface AuthUser {
  name?: string;
  email?: string;
  profileImage?: string | UserProfileImage;
}

interface UserProfileDropdownProps {
  isMobile?: boolean;
}

const UserProfileDropdown: FC<UserProfileDropdownProps> = ({ isMobile = false }): ReactNode => {
  const { user, isBuyer, isAgent, logout } = useAuth();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect((): (() => void) | void => {
    function handleClickOutside(event: MouseEvent): void {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return (): void => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  if (!user) return null;

  const profileImageUrl: string | undefined =
    typeof user.profileImage === "string"
      ? user.profileImage
      : user.profileImage?.url;

  const initials: string = user.name
    ?.split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase() || "U";

  const avatarColor: string = getInitialColor(initials);

  const handleLogout = async (): Promise<void> => {
    setIsLoggingOut(true);
    try {
      // Execute logout
      await logout();

      // Close dropdown immediately
      setIsOpen(false);

      // Wait for auth state to fully propagate through React
      // This ensures the UI has updated before navigation
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Redirect to homepage
      router.push("/");
    } catch (err) {
      console.error("Logout failed:", err);
      setIsLoggingOut(false);
    }
  };

  const navigateTo = (path: string): void => {
    router.push(path);
    setIsOpen(false);
  };

  // Mobile view
  if (isMobile) {
    return (
      <div className="flex flex-col gap-2 w-full">
        {/* User Info Section */}
        <div className="px-3 py-2 bg-gray-900 rounded-lg">
          <div className="flex items-center gap-3">
            {profileImageUrl ? (
              <Image
                src={profileImageUrl}
                alt={user.name || "User"}
                width={40}
                height={40}
                className="rounded-full object-cover flex-shrink-0"
              />
            ) : (
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0 ${avatarColor}`}
              >
                {initials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">{user.name}</p>
              <p className="text-xs text-gray-400 truncate">{user.email}</p>
              <p className="text-xs text-gray-500 capitalize mt-0.5">
                {isBuyer ? "Home Buyer" : "Real Estate Agent"}
              </p>
            </div>
          </div>
        </div>

        {/* Menu Items */}
        {isBuyer && (
          <>
            <button
              onClick={() => navigateTo("/buyer/favorites")}
              className="w-full px-3 py-2.5 text-left text-sm text-gray-300 hover:text-white hover:bg-gray-700 rounded-lg flex items-center gap-3 transition"
            >
              <Heart size={18} className="text-red-600 flex-shrink-0" />
              <span>My Favorites</span>
            </button>
            <button
              onClick={() => navigateTo("/buyer/saved-searches")}
              className="w-full px-3 py-2.5 text-left text-sm text-gray-300 hover:text-white hover:bg-gray-700 rounded-lg flex items-center gap-3 transition"
            >
              <Search size={18} className="text-red-600 flex-shrink-0" />
              <span>Saved Searches</span>
            </button>
            <button
              onClick={() => navigateTo("/buyer/profile")}
              className="w-full px-3 py-2.5 text-left text-sm text-gray-300 hover:text-white hover:bg-gray-700 rounded-lg flex items-center gap-3 transition"
            >
              <User size={18} className="text-red-600 flex-shrink-0" />
              <span>Property Requirements</span>
            </button>
          </>
        )}

        {isAgent && (
          <>
            <button
              onClick={() => navigateTo("/agent/favorites")}
              className="w-full px-3 py-2.5 text-left text-sm text-gray-300 hover:text-white hover:bg-gray-700 rounded-lg flex items-center gap-3 transition"
            >
              <Heart size={18} className="text-red-600 flex-shrink-0" />
              <span>My Favorites</span>
            </button>
            <button
              onClick={() => navigateTo("/agent/saved-searches")}
              className="w-full px-3 py-2.5 text-left text-sm text-gray-300 hover:text-white hover:bg-gray-700 rounded-lg flex items-center gap-3 transition"
            >
              <Search size={18} className="text-red-600 flex-shrink-0" />
              <span>Saved Searches</span>
            </button>
            <button
              onClick={() => navigateTo("/agent/properties")}
              className="w-full px-3 py-2.5 text-left text-sm text-gray-300 hover:text-white hover:bg-gray-700 rounded-lg flex items-center gap-3 transition"
            >
              <LayoutDashboard size={18} className="text-red-600 flex-shrink-0" />
              <span>My Dashboard</span>
            </button>
          </>
        )}

        <button
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="w-full px-3 py-2.5 text-left text-sm text-gray-300 hover:text-white hover:bg-red-900 rounded-lg flex items-center gap-3 transition disabled:opacity-50"
        >
          <LogOut size={18} className="text-red-600 flex-shrink-0" />
          <span>{isLoggingOut ? "Signing out..." : "Sign Out"}</span>
        </button>
      </div>
    );
  }

  // Desktop view
  return (
    <div className="relative" ref={dropdownRef}>
      {/* Avatar Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-2 py-1.5 hover:bg-gray-700 rounded-lg transition duration-200 group"
        aria-label="User menu"
        aria-expanded={isOpen}
      >
        {profileImageUrl ? (
          <Image
            src={profileImageUrl}
            alt={user.name || "User"}
            width={32}
            height={32}
            className="rounded-full object-cover flex-shrink-0"
          />
        ) : (
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-semibold text-xs flex-shrink-0 ${avatarColor}`}
          >
            {initials}
          </div>
        )}
        <ChevronDown size={14} className="text-gray-400 group-hover:text-gray-200 flex-shrink-0" />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-gray-200 z-50 overflow-hidden animate-in fade-in duration-150">
          {/* User Info */}
          <div className="px-4 py-3 border-b border-gray-100 bg-gradient-to-br from-gray-50 to-gray-100">
            <div className="flex items-center gap-3">
              {profileImageUrl ? (
                <Image
                  src={profileImageUrl}
                  alt={user.name || "User"}
                  width={40}
                  height={40}
                  className="rounded-full object-cover flex-shrink-0"
                />
              ) : (
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0 ${avatarColor}`}
                >
                  {initials}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900 truncate">{user.name}</p>
                <p className="text-xs text-gray-600 truncate">{user.email}</p>
                <p className="text-xs text-gray-500 capitalize mt-1">
                  {isBuyer ? "Home Buyer" : "Real Estate Agent"}
                </p>
              </div>
            </div>
          </div>

          {/* Menu Items */}
          <div className="py-2">
            {isBuyer && (
              <>
                <button
                  onClick={() => navigateTo("/buyer/favorites")}
                  className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-red-50 hover:text-red-600 flex items-center gap-3 transition"
                >
                  <Heart size={18} className="text-red-600 flex-shrink-0" />
                  <span className="font-medium">My Favorites</span>
                </button>
                <button
                  onClick={() => navigateTo("/buyer/saved-searches")}
                  className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-red-50 hover:text-red-600 flex items-center gap-3 transition"
                >
                  <Search size={18} className="text-red-600 flex-shrink-0" />
                  <span className="font-medium">Saved Searches</span>
                </button>
                <button
                  onClick={() => navigateTo("/buyer/profile")}
                  className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-red-50 hover:text-red-600 flex items-center gap-3 transition"
                >
                  <User size={18} className="text-red-600 flex-shrink-0" />
                  <span className="font-medium">Property Requirements</span>
                </button>
              </>
            )}

            {isAgent && (
              <>
                <button
                  onClick={() => navigateTo("/agent/favorites")}
                  className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-red-50 hover:text-red-600 flex items-center gap-3 transition"
                >
                  <Heart size={18} className="text-red-600 flex-shrink-0" />
                  <span className="font-medium">My Favorites</span>
                </button>
                <button
                  onClick={() => navigateTo("/agent/saved-searches")}
                  className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-red-50 hover:text-red-600 flex items-center gap-3 transition"
                >
                  <Search size={18} className="text-red-600 flex-shrink-0" />
                  <span className="font-medium">Saved Searches</span>
                </button>
                <button
                  onClick={() => navigateTo("/agent/properties")}
                  className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-red-50 hover:text-red-600 flex items-center gap-3 transition"
                >
                  <LayoutDashboard size={18} className="text-red-600 flex-shrink-0" />
                  <span className="font-medium">My Dashboard</span>
                </button>
              </>
            )}

            {/* Logout Button */}
            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-red-50 hover:text-red-600 flex items-center gap-3 transition border-t border-gray-100 mt-1 pt-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <LogOut size={18} className="text-red-600 flex-shrink-0" />
              <span className="font-medium">{isLoggingOut ? "Signing out..." : "Sign Out"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

function getInitialColor(initials: string): string {
  const colors: readonly string[] = [
    "bg-red-600",
    "bg-blue-600",
    "bg-green-600",
    "bg-purple-600",
    "bg-pink-600",
    "bg-indigo-600",
    "bg-yellow-600",
    "bg-teal-600",
  ];

  const charCode = initials.charCodeAt(0);
  const index = charCode % colors.length;
  return colors[index];
}

export default UserProfileDropdown;