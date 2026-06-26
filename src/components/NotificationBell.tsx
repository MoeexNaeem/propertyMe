"use client";

import { useEffect, useRef, useState, FC } from "react";
import { Bell } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

interface INotification {
  _id: string;
  title: string;
  message: string;
  propertyId?: string;
  propertyTitle?: string;
  isRead: boolean;
  createdAt: string;
}

const POLL_INTERVAL_MS = 30_000; // poll every 30 s

const NotificationBell: FC = () => {
  const { user, isBuyer, isAgent } = useAuth();
  const router = useRouter();
  const [notifications, setNotifications] = useState<INotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const active = !!user && (isBuyer || isAgent);
  const savedSearchesHref = isAgent ? "/agent/saved-searches" : "/buyer/saved-searches";

  useEffect(() => {
    if (!active) return;
    fetchNotifications();
    const interval = setInterval(fetchNotifications, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  // Close dropdown on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  async function fetchNotifications() {
    try {
      const res = await fetch("/api/buyer/notifications");
      if (!res.ok) return;
      const d = await res.json();
      setNotifications(d.notifications ?? []);
      setUnread(d.unreadCount ?? 0);
    } catch {
      // swallow
    }
  }

  async function handleOpen() {
    setOpen((v) => !v);
    if (!open && unread > 0) {
      // Mark all read when dropdown is opened
      try {
        await fetch("/api/buyer/notifications", { method: "PATCH" });
        setUnread(0);
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      } catch {
        // swallow
      }
    }
  }

  async function handleNotificationClick(n: INotification) {
    setOpen(false);
    if (n.propertyId) {
      router.push(`/properties/${n.propertyId}`);
    }
  }

  function timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60_000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  }

  if (!active) return null;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={handleOpen}
        className="relative p-2 rounded-full hover:bg-gray-100 transition"
        aria-label="Notifications"
      >
        <Bell size={20} className="text-gray-600" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center bg-red-600 text-white text-[10px] font-bold rounded-full px-1 leading-none">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-200 rounded-2xl shadow-xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
            <span className="text-sm font-semibold text-gray-800">Notifications</span>
            {notifications.length > 0 && (
              <button
                onClick={() => router.push(savedSearchesHref)}
                className="text-xs text-red-600 hover:underline"
              >
                Manage alerts
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-gray-400">
                No notifications yet.
                <br />
                <span className="text-xs">You&apos;ll be notified when new matches are listed.</span>
              </div>
            ) : (
              notifications.map((n) => (
                <button
                  key={n._id}
                  onClick={() => handleNotificationClick(n)}
                  className={`w-full px-4 py-3 text-left hover:bg-red-50 transition border-b border-gray-50 last:border-0 ${!n.isRead ? "bg-red-50/50" : ""}`}
                >
                  <div className="flex items-start gap-2">
                    <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${!n.isRead ? "bg-red-500" : "bg-gray-200"}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">{n.title}</p>
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.message}</p>
                      <p className="text-xs text-gray-400 mt-1">{timeAgo(n.createdAt)}</p>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
