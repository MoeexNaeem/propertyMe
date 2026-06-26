"use client";
import Link from "next/link";
import Image from "next/image";
import { useState, FC, ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";
import UserProfileDropdown from "./UserProfileDropdown";
import NotificationBell from "./NotificationBell";
import logo from "../images/logo.png";

interface NavLink {
  href: string;
  label: string;
}

const AuthSkeleton: FC = (): ReactNode => (
  <div className="flex items-center gap-4">
    <div className="w-8 h-8 bg-white/10 rounded-full animate-pulse" />
    <div className="w-28 h-9 bg-white/10 rounded-full animate-pulse" />
  </div>
);

const Navbar: FC = (): ReactNode => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const { isAuthenticated, isBuyer, isAgent, loading } = useAuth();

  const navLinks: readonly NavLink[] = [
    { href: "/listings", label: "All Listings" },
    { href: "/listings?condition=Brand+New", label: "New Launches" },
    { href: "/agents", label: "Agents" },
    { href: "/contact", label: "Contact" },
  ];

  const ctaHref = isAgent
    ? "/agent/properties/new"
    : isBuyer
      ? "/buyer/search-criteria"
      : "/login";

  const ctaLabel = isBuyer ? "Input My Search Criteria" : "List Property";

  return (
    <header className="bg-[#0d0d11] text-white sticky top-0 z-50 border-b border-white/[0.05] transition-all duration-300">
      {/* 3-Column Split for Absolute Middle Alignment */}
      <div className="max-w-7xl mx-auto h-[72px] flex items-center justify-between px-6 lg:px-8">
        {/* LOGO (Left Column) */}
        <div className="flex-1 flex justify-start items-center">
          <Link
            href="/"
            className="text-lg sm:text-xl font-black tracking-tight transition-opacity hover:opacity-90 flex items-center gap-2.5 shrink-0"
          >
            <Image
              src={logo}
              alt="Logo Icon"
              width={50}
              height={50}
              className="inline-block"
              style={{ height: "auto" }}
              priority
            />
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

        {/* NAVIGATION LINKS (Middle Column - Dead Center) */}
        <nav className="hidden md:flex flex-none items-center gap-8 lg:gap-10">
          {navLinks.map((link: NavLink) => (
            <Link
              key={link.href}
              href={link.href}
              className="group relative text-[14px] font-medium tracking-wide text-gray-400 hover:text-white py-2 transition-colors duration-200 ease-in-out"
            >
              <span>{link.label}</span>
              {/* Premium under-line smooth slide expand interaction */}
              <span className="absolute bottom-0 left-0 w-full h-[2px] bg-[#E60023] transform scale-x-0 origin-center transition-transform duration-300 ease-out group-hover:scale-x-100" />
            </Link>
          ))}
        </nav>

        {/* ACTIONS BUTTONS (Right Column) */}
        <div className="flex-1 flex justify-end items-center gap-6 shrink-0 hidden md:flex">
          {loading ? (
            <AuthSkeleton />
          ) : (
            <>
              {isAuthenticated ? (
                <div className="flex items-center gap-4">
                  <UserProfileDropdown />
                  <Link
                    href={ctaHref}
                    className="bg-[#E60023] hover:bg-[#CC001F] px-5 py-2 rounded-full text-[13px] font-semibold tracking-wide text-white transition-all duration-200 ease-in-out whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-[#E60023]/50 focus:ring-offset-2 focus:ring-offset-[#0d0d11]"
                  >
                    {ctaLabel}
                  </Link>
                </div>
              ) : (
                <div className="flex items-center gap-5">
                  <Link
                    href="/login"
                    className="text-[13px] font-medium tracking-wide text-gray-400 hover:text-white transition-colors duration-200 whitespace-nowrap"
                  >
                    Login
                  </Link>
                  <Link
                    href="/signup"
                    className="text-[13px] font-medium tracking-wide text-gray-400 hover:text-white transition-colors duration-200 whitespace-nowrap"
                  >
                    Sign Up
                  </Link>
                  <Link
                    href={ctaHref}
                    className="bg-[#E60023] hover:bg-[#CC001F] px-5 py-2 rounded-full text-[13px] font-semibold tracking-wide text-white transition-all duration-200 ease-in-out whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-[#E60023]/50 focus:ring-offset-2 focus:ring-offset-[#0d0d11]"
                  >
                    {ctaLabel}
                  </Link>
                </div>
              )}
            </>
          )}
        </div>

        {/* HAMBURGER TRIGGER (Mobile Layout Sync) */}
        <div className="flex-1 flex justify-end items-center md:hidden">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="flex flex-col gap-1.5 focus:outline-none p-2"
            aria-label="Toggle menu"
          >
            <span
              className={`block w-5 h-0.5 bg-gray-400 transition-all duration-300 ${isOpen ? "rotate-45 translate-y-2 bg-white" : ""}`}
            />
            <span
              className={`block w-5 h-0.5 bg-gray-400 transition-all duration-300 ${isOpen ? "opacity-0" : ""}`}
            />
            <span
              className={`block w-5 h-0.5 bg-gray-400 transition-all duration-300 ${isOpen ? "-rotate-45 -translate-y-2 bg-white" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* MOBILE DRAW COMPONENT */}
      {isOpen && (
        <nav className="md:hidden bg-[#0e0e12] border-t border-white/[0.04] px-6 py-6 animate-in fade-in slide-in-from-top-2 duration-200 absolute w-full left-0 shadow-2xl">
          <div className="flex flex-col gap-4">
            {navLinks.map((link: NavLink) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-[15px] font-medium tracking-wide text-gray-300 hover:text-white transition-colors duration-200 block py-1.5 border-b border-white/[0.02]"
                onClick={() => setIsOpen(false)}
              >
                {link.label}
              </Link>
            ))}

            <div className="pt-4 mt-2 flex flex-col gap-4">
              {loading ? (
                <div className="flex flex-col gap-3">
                  <div className="w-full h-11 bg-white/5 rounded-full animate-pulse" />
                  <div className="w-full h-11 bg-white/5 rounded-full animate-pulse" />
                </div>
              ) : (
                <>
                  {isAuthenticated ? (
                    <div className="flex flex-col gap-4">
                      <UserProfileDropdown isMobile={true} />
                      <Link
                        href={ctaHref}
                        className="bg-[#E60023] hover:bg-[#CC001F] px-4 py-3 rounded-full text-[14px] font-semibold text-white transition-colors duration-200 text-center w-full"
                        onClick={() => setIsOpen(false)}
                      >
                        {ctaLabel}
                      </Link>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-4">
                      <div className="grid grid-cols-2 gap-3">
                        <Link
                          href="/login"
                          className="text-[14px] font-medium text-gray-300 hover:text-white transition-colors duration-200 w-full text-center py-2.5 border border-white/10 rounded-full bg-white/[0.02]"
                          onClick={() => setIsOpen(false)}
                        >
                          Login
                        </Link>
                        <Link
                          href="/signup"
                          className="text-[14px] font-medium text-gray-300 hover:text-white transition-colors duration-200 w-full text-center py-2.5 border border-white/10 rounded-full bg-white/[0.02]"
                          onClick={() => setIsOpen(false)}
                        >
                          Sign Up
                        </Link>
                      </div>
                      <Link
                        href={ctaHref}
                        className="bg-[#E60023] hover:bg-[#CC001F] px-4 py-3 rounded-full text-[14px] font-semibold text-white transition-colors duration-200 text-center mt-1 w-full"
                        onClick={() => setIsOpen(false)}
                      >
                        {ctaLabel}
                      </Link>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
};

export default Navbar;
