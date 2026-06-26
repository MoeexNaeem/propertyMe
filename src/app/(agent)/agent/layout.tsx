"use client";

import {
  LogOut,
  Home,
  Plus,
  Users,
  User,
  Menu,
  X,
  CreditCard,
  LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useState, FC, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import just_logo from "../../../images/just_logo.png";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

interface AgentLayoutProps {
  children: ReactNode;
}

const AgentLayout: FC<AgentLayoutProps> = ({ children }): ReactNode => {
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const router = useRouter();
  const { logout } = useAuth();

  const handleLogout = async (): Promise<void> => {
    try {
      // Use AuthContext logout which handles both JWT and NextAuth/Google OAuth
      await logout();

      // Close sidebar
      setSidebarOpen(false);

      // Wait for auth state to propagate
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Redirect to listings
      router.push("/listings");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const navItems: readonly NavItem[] = [
    { label: "My Listings", href: "/agent/properties", icon: Home },
    { label: "Add Property", href: "/agent/properties/new", icon: Plus },
    { label: "Profile", href: "/agent/profile", icon: User },
    { label: "Billing & Plan", href: "/agent/billing", icon: CreditCard },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col lg:flex-row">

      {/* MOBILE OVERLAY — only renders when sidebar is open on mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR — fixed on mobile (slides in/out), static on desktop */}
      <aside
        className={`
          fixed top-0 left-0 h-full z-40 w-72 bg-white border-r border-gray-200 p-6 flex flex-col
          transition-transform duration-300
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
          lg:static lg:translate-x-0 lg:h-auto lg:min-h-screen lg:z-auto
        `}
      >
        <div className="flex items-center justify-between mb-8">
          <div className="flex flex-row items-center gap-1">
            <img
              src={just_logo.src}
              alt="Logo"
              width={32}
              height={32} 
              className="inline-block mr-2"
            />
            <Link href="/listings">
              <span
              style={{ color: "#A40A0E" }}
              className="inline-flex items-baseline font-bold"
            >
              Property
              <span className="text-[#BB9157]">Me</span>
              <span className="text-xs text-[#fff] ml-0.5">.sg</span>
            </span>
            </Link>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden"
            aria-label="Close menu"
          >
            <X size={24} />
          </button>
        </div>

        <nav className="flex flex-col gap-2 flex-1">
          {navItems.map(
            ({ label, href, icon: Icon }): ReactNode => (
              <a
                key={href}
                href={href}
                className="flex items-center gap-3 px-4 py-2.5 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors text-sm font-medium shrink-0 lg:shrink"
                aria-label={label}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
              </a>
            ),
          )}
          <button
          className="flex items-center gap-3 px-4 py-2.5 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors text-sm font-medium w-full cursor-pointer"
          aria-label="Logout"
          onClick={handleLogout}
        >
          <LogOut size={18} aria-hidden="true" />
          <span>Logout</span>
        </button>
        </nav>

        
      </aside>

      {/* HEADER — mobile only */}
      <div className="w-full lg:hidden bg-white border-b border-gray-200 p-4 flex items-center gap-3">
        <button
          onClick={() => setSidebarOpen(true)}
          className="p-2"
          aria-label="Open menu"
        >
          <Menu size={24} />
        </button>
        <div className="flex flex-row items-center gap-1">
            <img
              src={just_logo.src}
              alt="Logo"
              width={32}
              height={32}
              className="inline-block mr-2"
            />
            <Link href="/listings">
              <span
              style={{ color: "#A40A0E" }}
              className="inline-flex items-baseline font-bold"
            >
              Property
              <span className="text-[#BB9157]">Me</span>
              <span className="text-xs text-[#fff] ml-0.5">.sg</span>
            </span>
            </Link>
          </div>
      </div>

      {/* MAIN */}
      <main className="w-full lg:ml-10 p-4 sm:p-6 lg:p-8">
        <div className="max-w-6xl mx-auto">{children}</div>
      </main>
    </div>
  );
};

export default AgentLayout;