// @ts-nocheck
"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Mail } from "lucide-react";
import Link from "next/link";
import {
  LogOut,
  Users,
  Home,
  BarChart3,
  TrendingUp,
  AlertCircle,
  Loader,
  Clock,
  CheckCircle2,
  XCircle,
  Menu,
  X,
  Settings,
  HelpCircle,
  Trash2,
  Layers,
  FileSpreadsheet,
} from "lucide-react";
import { PlanLimitsPanel } from "@/components/admin/PlanLimitsPanel";
import { CeaDatasetUploadPanel } from "@/components/admin/CeaDatasetUploadPanel";

export default function AdminDashboard() {
  const router = useRouter();

  // Auth State
  const [isAuthenticated, setIsAuthenticated] = useState(null);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // UI State
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // ============ AUTHENTICATION ============

  useEffect(() => {
    checkAuthAndFetch();
  }, [router]);

  const checkAuthAndFetch = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", {
        credentials: "include",
      });

      if (!res.ok) {
        router.push("/admin/login");
        return;
      }

      const userData = await res.json();
      if (userData.role !== "admin") {
        router.push("/");
        return;
      }

      setUser(userData);
      setIsAuthenticated(true);
      await fetchDashboardStats();
    } catch (err) {
      console.error("Auth check failed:", err);
      router.push("/admin/login");
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  // ============ FETCH DASHBOARD STATS ============

  const fetchDashboardStats = async () => {
    try {
      setStatsLoading(true);

      // Fetch agents
      const agentsRes = await fetch("/api/admin/agents", { credentials: "include" });
      const buyersRes = await fetch("/api/admin/buyers", { credentials: "include" });
      const submissionsRes = await fetch("/api/contact-submissions", { credentials: "include" });

      if (!agentsRes.ok) {
        throw new Error("Failed to fetch stats");
      }

      const agentsData = await agentsRes.json();
      const buyersData = buyersRes.ok ? await buyersRes.json() : [];
      const submissionsData = submissionsRes.ok ? await submissionsRes.json() : { data: [] };

      const totalAgents = agentsData.length || 0;
      const verifiedAgents = agentsData.filter((a) => a.verificationStatus === "verified").length || 0;
      const rejectedAgents = agentsData.filter((a) => a.verificationStatus === "rejected").length || 0;
      const pendingAgents = totalAgents - verifiedAgents - rejectedAgents;
      const totalBuyers = buyersData.length || 0;
      
      // Contact submissions stats
      const totalSubmissions = submissionsData.total || 0;
      const newSubmissions = submissionsData.data?.filter((s) => s.status === "new").length || 0;

      setStats({
        totalAgents,
        verifiedAgents,
        pendingAgents,
        totalBuyers,
        totalSubmissions,
        newSubmissions,
      });
    } catch (err) {
      console.error("Failed to fetch stats:", err);
      setError("Failed to load dashboard statistics");
    } finally {
      setStatsLoading(false);
    }
  };

  // ============ HANDLERS ============

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/logout", {
        method: "POST",
        credentials: "include",
      });
      router.push("/admin/login");
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  const handleRefresh = async () => {
    await fetchDashboardStats();
  };

  // ============ RENDERING ============

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader size={48} className="animate-spin text-red-600 mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle size={48} className="text-red-600 mx-auto mb-4" />
          <p className="text-gray-600">Unauthorized access</p>
        </div>
      </div>
    );
  }

  const topPropertyTypes = stats && stats.propertyTypeStats
    ? Object.entries(stats.propertyTypeStats || {})
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
    : [];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo & Branding */}
            <div className="flex items-center gap-4">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden p-2 hover:bg-gray-100 rounded-lg transition"
                aria-label="Toggle sidebar"
              >
                {sidebarOpen ? (
                  <X size={24} className="text-gray-600" />
                ) : (
                  <Menu size={24} className="text-gray-600" />
                )}
              </button>
              <Link href="/admin/dashboard">
                <div className="text-2xl font-bold tracking-tight cursor-pointer">
                  SG<span className="text-red-600">Landed</span>
                </div>
              </Link>
              <span className="hidden sm:inline text-xs font-semibold text-red-600 bg-red-50 px-2 py-1 rounded">
                ADMIN
              </span>
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-4">
              <button
                onClick={handleRefresh}
                className="p-2 hover:bg-gray-100 rounded-lg transition hidden sm:block"
                aria-label="Refresh dashboard"
              >
                <BarChart3 size={20} className="text-gray-600" />
              </button>

              {/* User Menu */}
              <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
                <div className="hidden sm:block text-right">
                  <p className="text-sm font-medium text-gray-900">
                    {user?.adminRole === "super_admin" ? "Super Admin" : "Sub Admin"}
                  </p>
                  <p className="text-xs text-gray-500">{user?.email}</p>
                </div>
                <Link href="/admin/settings">
                  <button
                    className="p-2 hover:bg-gray-100 text-gray-600 rounded-lg transition"
                    aria-label="Settings"
                    title="Settings"
                  >
                    <Settings size={20} />
                  </button>
                </Link>
                <button
                  onClick={handleLogout}
                  className="p-2 hover:bg-red-50 text-red-600 rounded-lg transition"
                  aria-label="Logout"
                  title="Logout"
                >
                  <LogOut size={20} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <div className="bg-gradient-to-r from-red-600 to-red-700 rounded-lg shadow-lg p-8 text-white">
            <h1 className="text-3xl sm:text-4xl font-bold mb-2">
              Welcome back, {user?.adminRole === "super_admin" ? "Super Admin" : "Sub Admin"}!
            </h1>
            <p className="text-red-50 text-lg">Manage agents, properties, and platform activity</p>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
            <AlertCircle size={20} className="text-red-600 flex-shrink-0" />
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {/* Quick Stats */}
        {statsLoading ? (
          <div className="mb-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 animate-pulse"
              >
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
                <div className="h-8 bg-gray-200 rounded w-3/4"></div>
              </div>
            ))}
          </div>
        ) : stats ? (
          <div className="mb-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Agents */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm font-medium">Total Agents</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">
                    {stats.totalAgents}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    {stats.verifiedAgents} verified
                  </p>
                </div>
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Users size={28} className="text-blue-600" />
                </div>
              </div>
            </div>

            {/* Pending Agents */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm font-medium">Pending Agents</p>
                  <p className="text-3xl font-bold text-yellow-600 mt-2">
                    {stats.pendingAgents}
                  </p>
                  <p
                    className={`text-xs mt-2 ${
                      stats.pendingAgents > 0
                        ? "text-yellow-600"
                        : "text-green-600"
                    }`}
                  >
                    {stats.pendingAgents > 0
                      ? "Action needed"
                      : "All verified"}
                  </p>
                </div>
                <div className="p-3 bg-yellow-100 rounded-lg">
                  <Clock size={28} className="text-yellow-600" />
                </div>
              </div>
            </div>

            {/* Total Buyers */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm font-medium">Total Buyers</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">
                    {stats.totalBuyers}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    Active users
                  </p>
                </div>
                <div className="p-3 bg-green-100 rounded-lg">
                  <Users size={28} className="text-green-600" />
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* Main Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Verify Agents Card */}
          <Link href="/admin/verifyAgents">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition cursor-pointer h-full group">
              <div className="h-2 bg-gradient-to-r from-blue-600 to-blue-500"></div>
              <div className="p-6">
                <div className="flex items-start justify-between mb-6">
                  <div className="p-3 bg-blue-100 rounded-lg group-hover:bg-blue-200 transition">
                    <Users size={28} className="text-blue-600" />
                  </div>
                  <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-semibold rounded-full">
                    {stats?.pendingAgents || 0}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  Verify Agents
                </h3>
                <p className="text-gray-600 mb-4 text-sm">
                  Review pending agent registrations
                </p>

                <div className="flex items-center gap-2 text-blue-600 font-semibold group-hover:gap-3 transition text-sm">
                  <span>Manage</span>
                  <span>→</span>
                </div>
              </div>
            </div>
          </Link>

          {/* Manage Buyers Card */}
          <Link href="/admin/buyers">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition cursor-pointer h-full group">
              <div className="h-2 bg-gradient-to-r from-green-600 to-green-500"></div>
              <div className="p-6">
                <div className="flex items-start justify-between mb-6">
                  <div className="p-3 bg-green-100 rounded-lg group-hover:bg-green-200 transition">
                    <Users size={28} className="text-green-600" />
                  </div>
                  <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
                    {stats?.totalBuyers || 0}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  Manage Buyers
                </h3>
                <p className="text-gray-600 mb-4 text-sm">
                  View active buyer profiles
                </p>

                <div className="flex items-center gap-2 text-green-600 font-semibold group-hover:gap-3 transition text-sm">
                  <span>Manage</span>
                  <span>→</span>
                </div>
              </div>
            </div>
          </Link>

          {/* Verify Properties Card */}
          <Link href="/admin/verifyProperties">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition cursor-pointer h-full group">
              <div className="h-2 bg-gradient-to-r from-indigo-600 to-indigo-500"></div>
              <div className="p-6">
                <div className="flex items-start justify-between mb-6">
                  <div className="p-3 bg-indigo-100 rounded-lg group-hover:bg-indigo-200 transition">
                    <Home size={28} className="text-indigo-600" />
                  </div>
                  <span className="px-2 py-1 bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-full">
                    Review
                  </span>
                </div>

                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  Verify Properties
                </h3>
                <p className="text-gray-600 mb-4 text-sm">
                  Approve or reject pending listings
                </p>

                <div className="flex items-center gap-2 text-indigo-600 font-semibold group-hover:gap-3 transition text-sm">
                  <span>Review</span>
                  <span>→</span>
                </div>
              </div>
            </div>
          </Link>

          {/* Contact Submissions Card */}
          <Link href="/admin/contact-submissions">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition cursor-pointer h-full group">
              <div className="h-2 bg-gradient-to-r from-orange-600 to-orange-500"></div>
              <div className="p-6">
                <div className="flex items-start justify-between mb-6">
                  <div className="p-3 bg-orange-100 rounded-lg group-hover:bg-orange-200 transition">
                    <Mail size={28} className="text-orange-600" />
                  </div>
                  <span className="px-2 py-1 bg-orange-100 text-orange-700 text-xs font-semibold rounded-full">
                    {stats?.newSubmissions || 0} New
                  </span>
                </div>

                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  Contact Forms
                </h3>
                <p className="text-gray-600 mb-4 text-sm">
                  {stats?.totalSubmissions || 0} total submissions
                </p>

                <div className="flex items-center gap-2 text-orange-600 font-semibold group-hover:gap-3 transition text-sm">
                  <span>View All</span>
                  <span>→</span>
                </div>
              </div>
            </div>
          </Link>

          {/* Trash Bin Card */}
          <Link href="/admin/trash">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition cursor-pointer h-full group">
              <div className="h-2 bg-gradient-to-r from-red-500 to-red-600"></div>
              <div className="p-6">
                <div className="flex items-start justify-between mb-6">
                  <div className="p-3 bg-red-100 rounded-lg group-hover:bg-red-200 transition">
                    <Trash2 size={28} className="text-red-600" />
                  </div>
                  <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-semibold rounded-full">
                    Deleted
                  </span>
                </div>

                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  Trash Bin
                </h3>
                <p className="text-gray-600 mb-4 text-sm">
                  Manage deleted items
                </p>

                <div className="flex items-center gap-2 text-red-600 font-semibold group-hover:gap-3 transition text-sm">
                  <span>View Trash</span>
                  <span>→</span>
                </div>
              </div>
            </div>
          </Link>
          {user?.adminRole === "super_admin" && (
            <Link href="/admin/dashboard#plan-limits">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition cursor-pointer h-full group">
                <div className="h-2 bg-gradient-to-r from-teal-600 to-teal-500"></div>
                <div className="p-6">
                  <div className="flex items-start justify-between mb-6">
                    <div className="p-3 bg-teal-100 rounded-lg group-hover:bg-teal-200 transition">
                      <Layers size={28} className="text-teal-600" />
                    </div>
                    <span className="px-2 py-1 bg-teal-100 text-teal-700 text-xs font-semibold rounded-full">
                      Plans
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-gray-900 mb-2">
                    Plan Listing Limits
                  </h3>
                  <p className="text-gray-600 mb-4 text-sm">
                    Set max listings for Starter, Standard &amp; Pro
                  </p>

                  <div className="flex items-center gap-2 text-teal-600 font-semibold group-hover:gap-3 transition text-sm">
                    <span>Configure</span>
                    <span>→</span>
                  </div>
                </div>
              </div>
            </Link>
          )}
          {user?.adminRole === "super_admin" && (
            <Link href="/admin/dashboard#cea-datasets">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition cursor-pointer h-full group">
                <div className="h-2 bg-gradient-to-r from-rose-600 to-rose-500"></div>
                <div className="p-6">
                  <div className="flex items-start justify-between mb-6">
                    <div className="p-3 bg-rose-100 rounded-lg group-hover:bg-rose-200 transition">
                      <FileSpreadsheet size={28} className="text-rose-600" />
                    </div>
                    <span className="px-2 py-1 bg-rose-100 text-rose-700 text-xs font-semibold rounded-full">
                      Upload
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-gray-900 mb-2">
                    CEA Datasets
                  </h3>
                  <p className="text-gray-600 mb-4 text-sm">
                    Upload CEA register and phone files
                  </p>

                  <div className="flex items-center gap-2 text-rose-600 font-semibold group-hover:gap-3 transition text-sm">
                    <span>Manage</span>
                    <span>→</span>
                  </div>
                </div>
              </div>
            </Link>
          )}
          {user?.adminRole === "super_admin" && (
            <Link href="/admin/subadmins">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition cursor-pointer h-full group">
                <div className="h-2 bg-gradient-to-r from-purple-600 to-purple-500"></div>
                <div className="p-6">
                  <div className="flex items-start justify-between mb-6">
                    <div className="p-3 bg-purple-100 rounded-lg group-hover:bg-purple-200 transition">
                      <Users size={28} className="text-purple-600" />
                    </div>
                    <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-semibold rounded-full">
                      Admin
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-gray-900 mb-2">
                    Manage Subadmins
                  </h3>
                  <p className="text-gray-600 mb-4 text-sm">
                    Control admin access
                  </p>

                  <div className="flex items-center gap-2 text-purple-600 font-semibold group-hover:gap-3 transition text-sm">
                    <span>Manage</span>
                    <span>→</span>
                  </div>
                </div>
              </div>
            </Link>
          )}
        </div>

        {user?.adminRole === "super_admin" && (
          <div className="mb-8 space-y-8">
            <CeaDatasetUploadPanel id="cea-datasets" />
            <PlanLimitsPanel id="plan-limits" compact />
          </div>
        )}

        {/* Statistics Section */}
        {stats && topPropertyTypes.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Top Property Types */}
            <div className="lg:col-span-2 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">
                Top Property Types
              </h2>

              <div className="space-y-4">
                {topPropertyTypes.map(([type, count], index) => (
                  <div key={type} className="flex items-center gap-4">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                      <span className="text-sm font-bold text-red-600">
                        {index + 1}
                      </span>
                    </div>

                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-medium text-gray-900">
                          {type}
                        </p>
                        <span className="text-sm font-semibold text-gray-900">
                          {count} properties
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-gradient-to-r from-red-500 to-red-600 h-2 rounded-full transition-all"
                          style={{
                            width: `${
                              (count / stats.totalProperties) * 100
                            }%`,
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">
                Quick Actions
              </h2>

              <div className="space-y-3">
                <Link href="/admin/verifyAgents">
                  <button className="w-full px-4 py-3 bg-blue-50 hover:bg-blue-100 text-blue-700 font-medium rounded-lg transition flex items-center gap-2">
                    <Users size={18} />
                    Review Agents
                  </button>
                </Link>

                <Link href="/admin/verifyProperties">
                  <button className="w-full px-4 py-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-medium rounded-lg transition flex items-center gap-2">
                    <Home size={18} />
                    Review Properties
                  </button>
                </Link>

                <Link href="/admin/buyers">
                  <button className="w-full px-4 py-3 bg-green-50 hover:bg-green-100 text-green-700 font-medium rounded-lg transition flex items-center gap-2">
                    <Users size={18} />
                    View Buyers
                  </button>
                </Link>

                {user?.adminRole === "super_admin" && (
                  <Link href="/admin/subadmins">
                    <button className="w-full px-4 py-3 bg-purple-50 hover:bg-purple-100 text-purple-700 font-medium rounded-lg transition flex items-center gap-2">
                      <Users size={18} />
                      Manage Subadmins
                    </button>
                  </Link>
                )}

                <Link href="/admin/settings">
                  <button className="w-full px-4 py-3 bg-gray-50 hover:bg-gray-100 text-gray-700 font-medium rounded-lg transition flex items-center gap-2">
                    <Settings size={18} />
                    Settings
                  </button>
                </Link>

                <button
                  onClick={handleRefresh}
                  className="w-full px-4 py-3 bg-green-50 hover:bg-green-100 text-green-700 font-medium rounded-lg transition flex items-center gap-2"
                >
                  <BarChart3 size={18} />
                  Refresh Stats
                </button>

                <button
                  onClick={handleLogout}
                  className="w-full px-4 py-3 bg-red-50 hover:bg-red-100 text-red-700 font-medium rounded-lg transition flex items-center gap-2"
                >
                  <LogOut size={18} />
                  Logout
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-12 pt-8 border-t border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">About</h4>
              <p className="text-gray-600 text-sm">
                SGLanded Admin Dashboard - Manage your real estate platform
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Support</h4>
              <p className="text-gray-600 text-sm">
                Contact support@sglanded.com for assistance
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Version</h4>
              <p className="text-gray-600 text-sm">Admin Dashboard v1.0</p>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-200 text-center text-gray-500 text-sm">
            <p>© 2026 SGLanded. All rights reserved.</p>
          </div>
        </div>
      </div>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        ></div>
      )}
    </div>
  );
}