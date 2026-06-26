// @ts-nocheck
"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  UserCheck,
  UserX,
  Search,
  Filter,
  Mail,
  Phone,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader,
  ChevronDown,
  Clock,
  MapPin,
  Star,
  Download,
  Trash2,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import Link from "next/link";

const VERIFICATION_STATUS = {
  verified: {
    color: "bg-green-100",
    textColor: "text-green-700",
    bgButton: "bg-green-50",
    borderColor: "border-green-200",
    iconComponent: CheckCircle2,
    label: "Verified",
  },
  unverified: {
    color: "bg-yellow-100",
    textColor: "text-yellow-700",
    bgButton: "bg-yellow-50",
    borderColor: "border-yellow-200",
    iconComponent: Clock,
    label: "Pending Verification",
  },
  rejected: {
    color: "bg-red-100",
    textColor: "text-red-700",
    bgButton: "bg-red-50",
    borderColor: "border-red-200",
    iconComponent: XCircle,
    label: "Rejected",
  },
};

const CEA_DATASET_STATUS = {
  matched: { label: "CEA matched", className: "bg-green-50 text-green-700 border-green-200" },
  not_found: { label: "CEA not found", className: "bg-red-50 text-red-700 border-red-200" },
  name_mismatch: { label: "Name mismatch", className: "bg-yellow-50 text-yellow-700 border-yellow-200" },
  expired: { label: "CEA expired", className: "bg-red-50 text-red-700 border-red-200" },
  error: { label: "CEA check error", className: "bg-red-50 text-red-700 border-red-200" },
  not_checked: { label: "CEA not checked", className: "bg-gray-50 text-gray-700 border-gray-200" },
};

const CEA_PHONE_STATUS = {
  verified: { label: "Phone matched", className: "bg-green-50 text-green-700 border-green-200" },
  failed: { label: "Phone mismatch", className: "bg-red-50 text-red-700 border-red-200" },
  unavailable: { label: "Phone check unavailable", className: "bg-gray-50 text-gray-700 border-gray-200" },
  format_validated: {
    label: "Phone format only",
    className: "bg-yellow-50 text-yellow-700 border-yellow-200",
  },
  not_checked: { label: "Phone not checked", className: "bg-gray-50 text-gray-700 border-gray-200" },
};

export default function VerifyAgentsPage() {
  const router = useRouter();

  // Auth & Loading
  const [isAuthenticated, setIsAuthenticated] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitStatus, setSubmitStatus] = useState(null);

  // Data
  const [agents, setAgents] = useState([]);

  // UI State
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortBy, setSortBy] = useState("recent");
  const [expandedAgent, setExpandedAgent] = useState(null);
  const [layoutMode, setLayoutMode] = useState("two"); // 'one' or 'two' columns

  // Action State
  const [actioningId, setActioningId] = useState(null);
  const [actionType, setActionType] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    agentId: null,
    agentName: "",
    action: null,
  });

  // Bulk Delete State
  const [selectedAgents, setSelectedAgents] = useState(new Set());
  const [deleteConfirmDialog, setDeleteConfirmDialog] = useState({
    isOpen: false,
    agentId: null,
    agentName: "",
    type: null, // 'single' or 'bulk'
    count: 0,
  });
  const [isExporting, setIsExporting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // ============ AUTHENTICATION & DATA FETCH ============

  useEffect(() => {
    const checkAuthAndFetch = async () => {
      try {
        // Check if admin
        const authRes = await fetch("/api/auth/me", {
          credentials: "include",
        });

        if (!authRes.ok) {
          router.push("/admin/login");
          return;
        }

        const user = await authRes.json();
        if (user.role !== "admin") {
          router.push("/");
          return;
        }

        setIsAuthenticated(true);

        // Refresh stale CEA checks (e.g. ENOENT from old bad path at signup)
        await fetch("/api/admin/agents/recheck-cea", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        }).catch(() => {
          /* non-fatal — still load agent list */
        });

        // Fetch agents
        const agentsRes = await fetch("/api/admin/agents", {
          credentials: "include",
        });

        if (!agentsRes.ok) {
          throw new Error("Failed to fetch agents");
        }

        const agentsData = await agentsRes.json();
        setAgents(agentsData || []);
      } catch (err) {
        console.error("Error:", err);
        setError(err.message || "Failed to load data");
      } finally {
        setIsLoading(false);
      }
    };

    checkAuthAndFetch();
  }, [router]);

  // ============ FILTERING & SORTING ============

  const filteredAgents = useMemo(() => {
    return agents.filter((agent) => {
      const matchesSearch =
        agent.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        agent.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        agent.phone?.includes(searchQuery);

      let matchesStatus = true;
      if (filterStatus === "verified") {
        matchesStatus = agent.verificationStatus === "verified";
      } else if (filterStatus === "unverified") {
        matchesStatus = agent.verificationStatus === "pending";
      }

      return matchesSearch && matchesStatus;
    });
  }, [agents, searchQuery, filterStatus]);

  const sortedAgents = useMemo(() => {
    const sorted = [...filteredAgents];

    switch (sortBy) {
      case "name-asc":
        return sorted.sort((a, b) =>
          (a.name || "").localeCompare(b.name || ""),
        );
      case "name-desc":
        return sorted.sort((a, b) =>
          (b.name || "").localeCompare(a.name || ""),
        );
      case "recent":
        return sorted.sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime(),
        );
      case "oldest":
        return sorted.sort(
          (a, b) =>
            new Date(a.createdAt || 0).getTime() -
            new Date(b.createdAt || 0).getTime(),
        );
      default:
        return sorted;
    }
  }, [filteredAgents, sortBy]);

  // ============ HANDLERS ============

  const handleAction = useCallback((agentId, agentName, action) => {
    setConfirmDialog({
      isOpen: true,
      agentId,
      agentName,
      action,
    });
  }, []);

  const confirmAction = async () => {
    const { agentId, action } = confirmDialog;

    if (!agentId || !action) return;

    setActioningId(agentId);
    setActionType(action);
    setConfirmDialog({
      isOpen: false,
      agentId: null,
      agentName: "",
      action: null,
    });

    try {
      const response = await apiRequest(
        `/api/admin/agents/${agentId}`,
        "PATCH",
        {
          action,
        },
      );

      // Update local state with the response from server
      setAgents((prevAgents) =>
        prevAgents.map((agent) =>
          agent._id === agentId
            ? {
                ...agent,
                isVerified: response.isVerified,
                verificationStatus: response.verificationStatus,
              }
            : agent,
        ),
      );

      setSubmitStatus({
        type: "success",
        message: `Agent ${action === "approve" ? "approved" : "rejected"} successfully!`,
      });

      // Clear expanded agent
      setExpandedAgent(null);

      // Clear message after 3 seconds
      setTimeout(() => {
        setSubmitStatus(null);
      }, 3000);
    } catch (err) {
      console.error("Action error:", err);
      setSubmitStatus({
        type: "error",
        message: err.message || `Failed to ${action} agent`,
      });
    } finally {
      setActioningId(null);
      setActionType(null);
    }
  };

  const cancelAction = () => {
    setConfirmDialog({
      isOpen: false,
      agentId: null,
      agentName: "",
      action: null,
    });
  };

  // Delete handler
  const handleDeleteAgent = useCallback((agentId, agentName) => {
    setDeleteConfirmDialog({
      isOpen: true,
      agentId,
      agentName,
      type: "single",
      count: 1,
    });
  }, []);

  const confirmDelete = async () => {
    const { agentId, type } = deleteConfirmDialog;
    if (!agentId) return;

    setIsDeleting(true);
    setDeleteConfirmDialog({
      isOpen: false,
      agentId: null,
      agentName: "",
      type: null,
      count: 0,
    });

    try {
      const response = await fetch(`/api/admin/agents/${agentId}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to delete agent");
      }

      // Remove from UI
      setAgents((prev) => prev.filter((a) => a._id !== agentId));
      setSelectedAgents((prev) => {
        const newSet = new Set(prev);
        newSet.delete(agentId);
        return newSet;
      });

      setSubmitStatus({
        type: "success",
        message: "Agent deleted successfully!",
      });

      setTimeout(() => setSubmitStatus(null), 3000);
    } catch (err) {
      console.error("Delete error:", err);
      setSubmitStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to delete agent",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const cancelDelete = () => {
    setDeleteConfirmDialog({
      isOpen: false,
      agentId: null,
      agentName: "",
      type: null,
      count: 0,
    });
  };

  // Export handler
  const handleExport = async () => {
    setIsExporting(true);
    try {
      const response = await fetch("/api/admin/agents/export", {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to export agents");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `agents_export_${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      setSubmitStatus({
        type: "success",
        message: "Agents exported successfully!",
      });

      setTimeout(() => setSubmitStatus(null), 3000);
    } catch (err) {
      console.error("Export error:", err);
      setSubmitStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to export agents",
      });
    } finally {
      setIsExporting(false);
    }
  };

  // Bulk delete handler
  const handleBulkDelete = async () => {
    if (selectedAgents.size === 0) {
      setSubmitStatus({
        type: "error",
        message: "Please select agents to delete",
      });
      return;
    }

    const agentIds = Array.from(selectedAgents);
    setDeleteConfirmDialog({
      isOpen: true,
      agentId: null,
      agentName: "",
      type: "bulk",
      count: selectedAgents.size,
    });
  };

  const confirmBulkDelete = async () => {
    const agentIds = Array.from(selectedAgents);
    setIsDeleting(true);
    setDeleteConfirmDialog({
      isOpen: false,
      agentId: null,
      agentName: "",
      type: null,
      count: 0,
    });

    try {
      const response = await fetch("/api/admin/agents/bulk-delete", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentIds }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.details || error.error);
      }

      const data = await response.json();

      // Remove from UI
      setAgents((prev) => prev.filter((a) => !agentIds.includes(a._id)));
      setSelectedAgents(new Set());

      setSubmitStatus({
        type: "success",
        message: `${data.deletedCount} agents deleted successfully!`,
      });

      setTimeout(() => setSubmitStatus(null), 3000);
    } catch (err) {
      console.error("Bulk delete error:", err);
      setSubmitStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to delete agents",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleSelectAgent = (agentId) => {
    setSelectedAgents((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(agentId)) {
        newSet.delete(agentId);
      } else {
        newSet.add(agentId);
      }
      return newSet;
    });
  };

  const toggleSelectAll = () => {
    if (selectedAgents.size === sortedAgents.length) {
      setSelectedAgents(new Set());
    } else {
      setSelectedAgents(new Set(sortedAgents.map((a) => a._id)));
    }
  };

  // ============ RENDERING ============

  if (isAuthenticated === null || isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader
            size={48}
            className="animate-spin text-red-600 mx-auto mb-4"
          />
          <p className="text-gray-600">Loading agents...</p>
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

  const verifiedCount = agents.filter(
    (a) => a.verificationStatus === "verified",
  ).length;
  const unverifiedCount = agents.filter(
    (a) => a.verificationStatus === "pending",
  ).length;
  const rejectedCount = agents.filter(
    (a) => a.verificationStatus === "rejected",
  ).length;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                <UserCheck size={32} className="text-red-600" />
                Agent Verification
              </h1>
              <p className="text-gray-600 mt-1">
                Review and manage agent profiles
              </p>
            </div>

            <Link href="/admin/dashboard">
              <button className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition">
                ← Back to Dashboard
              </button>
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">
                  Total Agents
                </p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {agents.length}
                </p>
              </div>
              <UserCheck size={32} className="text-blue-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Verified</p>
                <p className="text-3xl font-bold text-green-600 mt-2">
                  {verifiedCount}
                </p>
              </div>
              <CheckCircle2 size={32} className="text-green-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">
                  Pending Review
                </p>
                <p className="text-3xl font-bold text-yellow-600 mt-2">
                  {unverifiedCount}
                </p>
              </div>
              <Clock size={32} className="text-yellow-500" />
            </div>
          </div>
        </div>

        {/* Status Message */}
        {submitStatus && (
          <div
            className={`mb-6 p-4 rounded-lg border-l-4 ${
              submitStatus.type === "success"
                ? "bg-green-50 border-green-500"
                : "bg-red-50 border-red-500"
            }`}
          >
            <div className="flex items-center gap-3">
              {submitStatus.type === "success" ? (
                <CheckCircle2 size={20} className="text-green-600" />
              ) : (
                <AlertCircle size={20} className="text-red-600" />
              )}
              <p
                className={
                  submitStatus.type === "success"
                    ? "text-green-800"
                    : "text-red-800"
                }
              >
                {submitStatus.message}
              </p>
            </div>
          </div>
        )}

        {/* Filters & Search */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search */}
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-3 text-gray-400"
              />
              <input
                type="text"
                placeholder="Search by name, email, or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            {/* Filter Status */}
            <div className="relative">
              <Filter
                size={18}
                className="absolute left-3 top-3 text-gray-400"
              />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 appearance-none bg-white"
              >
                <option value="all">All Agents</option>
                <option value="verified">Verified</option>
                <option value="unverified">Pending Review</option>
              </select>
            </div>

            {/* Sort */}
            <div className="relative">
              <Filter
                size={18}
                className="absolute left-3 top-3 text-gray-400"
              />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 appearance-none bg-white"
              >
                <option value="recent">Most Recent</option>
                <option value="oldest">Oldest First</option>
                <option value="name-asc">Name (A-Z)</option>
                <option value="name-desc">Name (Z-A)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Layout Toggle & Actions */}
        <div className="mb-6 flex justify-between items-center gap-2 flex-wrap">
          <div className="flex gap-2">
            <button
              onClick={() => setLayoutMode("two")}
              className={`px-4 py-2 rounded-lg font-medium transition flex items-center gap-2 ${
                layoutMode === "two"
                  ? "bg-red-600 text-white"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <rect x="1" y="2" width="8" height="16" rx="1" />
                <rect x="11" y="2" width="8" height="16" rx="1" />
              </svg>
              Two Column
            </button>
            <button
              onClick={() => setLayoutMode("one")}
              className={`px-4 py-2 rounded-lg font-medium transition flex items-center gap-2 ${
                layoutMode === "one"
                  ? "bg-red-600 text-white"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <rect x="1" y="2" width="18" height="16" rx="1" />
              </svg>
              One Column
            </button>
          </div>

          <div className="flex gap-2">
            {/* Export Button */}
            <button
              onClick={handleExport}
              disabled={isExporting || agents.length === 0}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg font-medium transition flex items-center gap-2"
            >
              {isExporting ? (
                <Loader size={18} className="animate-spin" />
              ) : (
                <Download size={18} />
              )}
              {isExporting ? "Exporting..." : "Export CSV"}
            </button>

            {/* Bulk Delete Button */}
            {selectedAgents.size > 0 && (
              <button
                onClick={handleBulkDelete}
                disabled={isDeleting}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-lg font-medium transition flex items-center gap-2"
              >
                {isDeleting ? (
                  <Loader size={18} className="animate-spin" />
                ) : (
                  <Trash2 size={18} />
                )}
                Delete ({selectedAgents.size})
              </button>
            )}
          </div>
        </div>

        {/* Error State */}
        {error && !isLoading && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <AlertCircle size={48} className="text-red-600 mx-auto mb-4" />
            <p className="text-red-800 font-medium">{error}</p>
          </div>
        )}

        {/* Empty State */}
        {sortedAgents.length === 0 && !error && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
            <UserX size={48} className="text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 font-medium mb-2">No agents found</p>
            <p className="text-gray-500 text-sm">
              {searchQuery || filterStatus !== "all"
                ? "Try adjusting your filters"
                : "No agents have signed up yet"}
            </p>
          </div>
        )}

        {/* Agents List */}
        <div
          className={`grid gap-4 ${
            layoutMode === "two" ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"
          }`}
        >
          {sortedAgents.map((agent) => {
            const statusConfig =
              agent.verificationStatus === "verified"
                ? VERIFICATION_STATUS.verified
                : agent.verificationStatus === "rejected"
                  ? VERIFICATION_STATUS.rejected
                  : VERIFICATION_STATUS.unverified;

            const IconComponent = statusConfig.iconComponent;

            return (
              <div
                key={agent._id}
                className={`bg-white rounded-lg shadow-sm border-l-4 overflow-hidden ${statusConfig.borderColor}`}
              >
                <div className="p-4">
                  {/* Main Row: Checkbox + Name + Badge + Email + Phone + Delete + Expand */}
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      {/* Checkbox */}
                      <input
                        type="checkbox"
                        checked={selectedAgents.has(agent._id)}
                        onChange={() => toggleSelectAgent(agent._id)}
                        className="w-5 h-5 text-red-600 rounded cursor-pointer"
                      />
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${statusConfig.color}`}
                      >
                        <IconComponent size={18} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-gray-900 text-sm md:text-base truncate">
                            {agent.name}
                          </h3>
                          <span
                            className={`shrink-0 inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${statusConfig.color} ${statusConfig.textColor}`}
                          >
                            {statusConfig.label}
                          </span>
                          <span
                            className={`shrink-0 inline-block px-2 py-0.5 rounded-full text-xs font-semibold border ${
                              (CEA_DATASET_STATUS[agent.ceaDatasetCheckStatus] ||
                                CEA_DATASET_STATUS.not_checked).className
                            }`}
                            title="System check: agent name + CEA number against CEA register"
                          >
                            {(CEA_DATASET_STATUS[agent.ceaDatasetCheckStatus] ||
                              CEA_DATASET_STATUS.not_checked).label}
                          </span>
                          <span
                            className={`shrink-0 inline-block px-2 py-0.5 rounded-full text-xs font-semibold border ${
                              (CEA_PHONE_STATUS[agent.ceaPhoneCheckStatus] ||
                                CEA_PHONE_STATUS.not_checked).className
                            }`}
                            title="System check: phone number against uploaded CEA phone register"
                          >
                            {(CEA_PHONE_STATUS[agent.ceaPhoneCheckStatus] ||
                              CEA_PHONE_STATUS.not_checked).label}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {/* Delete Button */}
                      <button
                        onClick={() => handleDeleteAgent(agent._id, agent.name)}
                        disabled={isDeleting}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-lg transition disabled:opacity-50"
                        title="Delete agent"
                      >
                        <Trash2 size={18} />
                      </button>

                      {/* Expand Button */}
                      <button
                        onClick={() =>
                          setExpandedAgent(
                            expandedAgent === agent._id ? null : agent._id,
                          )
                        }
                        className="text-gray-400 hover:text-gray-600 shrink-0"
                      >
                        <ChevronDown
                          size={20}
                          className={`transition-transform ${
                            expandedAgent === agent._id ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Contact Info Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3 pb-3 border-b border-gray-200">
                    <div className="flex items-center gap-2 min-w-0">
                      <Mail size={14} className="text-gray-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs text-gray-600">Email</p>
                        <p className="text-xs md:text-sm text-gray-900 break-all truncate">
                          {agent.email}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 min-w-0">
                      <Phone size={14} className="text-gray-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs text-gray-600">Phone</p>
                        <p className="text-xs md:text-sm text-gray-900 truncate">
                          {agent.phone || "Not provided"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Details */}
                  {expandedAgent === agent._id && (
                    <div className="mb-3 pb-3 border-b border-gray-200">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            Designation
                          </label>
                          <p className="text-sm text-gray-900">
                            {agent.designation || "Not specified"}
                          </p>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            CEA Registration Number
                          </label>
                          <p className="text-sm text-gray-900">
                            {agent.ceaRegistrationNumber || "Not specified"}
                          </p>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            CEA Dataset Check Result
                          </label>
                          <p className="text-sm text-gray-900">
                            {(CEA_DATASET_STATUS[agent.ceaDatasetCheckStatus] ||
                              CEA_DATASET_STATUS.not_checked).label}
                            {agent.ceaDatasetMatchedName &&
                            agent.ceaDatasetCheckStatus !== "matched" ? (
                              <span className="text-gray-600">
                                {" "}
                                (dataset name: {agent.ceaDatasetMatchedName})
                              </span>
                            ) : null}
                          </p>
                          {agent.ceaDatasetCheckStatus === "not_found" ? (
                            <p className="text-xs text-amber-700 mt-1">
                              The system could not find this CEA number in the official
                              register copy ({`dataset/CEA.csv`} in MongoDB). Confirm the
                              number matches the register exactly (e.g. R017147Z ends with
                              letter Z, not I). Refresh this page to re-run the check after
                              the dataset is loaded.
                            </p>
                          ) : null}
                          {agent.ceaDatasetError &&
                          agent.ceaDatasetCheckStatus === "error" ? (
                            <p className="text-xs text-red-600 mt-1">
                              {agent.ceaDatasetError.includes("ENOENT") ||
                              agent.ceaDatasetError.includes("no such file")
                                ? "CEA dataset was unavailable when this agent signed up. Refresh the page to re-check."
                                : agent.ceaDatasetError}
                            </p>
                          ) : null}
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            Phone Register Check Result
                          </label>
                          <p className="text-sm text-gray-900">
                            {(CEA_PHONE_STATUS[agent.ceaPhoneCheckStatus] ||
                              CEA_PHONE_STATUS.not_checked).label}
                          </p>
                          {agent.ceaPhoneCheckStatus === "format_validated" ? (
                            <p className="text-xs text-amber-700 mt-1">
                              Phone format is valid, but no CEA phone register was uploaded when
                              this agent signed up. Upload the phone register and refresh to
                              require an exact phone + CEA match.
                            </p>
                          ) : null}
                          {agent.ceaPhoneCheckStatus === "failed" &&
                          agent.ceaPhoneCheckError ? (
                            <p className="text-xs text-red-600 mt-1">
                              {agent.ceaPhoneCheckError}
                            </p>
                          ) : null}
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            Signup Date
                          </label>
                          <div className="flex items-center gap-2">
                            <Calendar size={14} className="text-gray-400" />
                            <p className="text-sm text-gray-900">
                              {new Date(agent.createdAt).toLocaleDateString(
                                "en-US",
                                {
                                  year: "numeric",
                                  month: "long",
                                  day: "numeric",
                                },
                              )}
                            </p>
                          </div>
                        </div>

                        {agent.profileImage?.url && (
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-2">
                              Profile Picture
                            </label>
                            <img
                              src={agent.profileImage.url}
                              alt={agent.name}
                              className="w-16 h-16 rounded-lg object-cover border border-gray-200"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  {agent.verificationStatus !== "verified" && (
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={() =>
                          handleAction(agent._id, agent.name, "approve")
                        }
                        disabled={actioningId === agent._id}
                        className="flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-semibold py-2 rounded-lg transition"
                      >
                        {actioningId === agent._id &&
                        actionType === "approve" ? (
                          <Loader size={16} className="animate-spin" />
                        ) : (
                          <UserCheck size={16} />
                        )}
                        {actioningId === agent._id && actionType === "approve"
                          ? "Approving..."
                          : "Approve"}
                      </button>

                      <button
                        onClick={() =>
                          handleAction(agent._id, agent.name, "reject")
                        }
                        disabled={actioningId === agent._id}
                        className="flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white font-semibold py-2 rounded-lg transition"
                      >
                        {actioningId === agent._id &&
                        actionType === "reject" ? (
                          <Loader size={16} className="animate-spin" />
                        ) : (
                          <UserX size={16} />
                        )}
                        {actioningId === agent._id && actionType === "reject"
                          ? "Rejecting..."
                          : "Reject"}
                      </button>
                    </div>
                  )}

                  {agent.verificationStatus === "verified" && (
                    <div>
                      <button
                        onClick={() =>
                          handleAction(agent._id, agent.name, "reject")
                        }
                        disabled={actioningId === agent._id}
                        className="w-full flex items-center justify-center gap-2 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-400 text-white font-semibold py-2 rounded-lg transition"
                      >
                        {actioningId === agent._id &&
                        actionType === "reject" ? (
                          <Loader size={16} className="animate-spin" />
                        ) : (
                          <UserX size={16} />
                        )}
                        {actioningId === agent._id && actionType === "reject"
                          ? "Revoking..."
                          : "Revoke Verification"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Confirmation Dialog */}
      {confirmDialog.isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="p-6">
              <div className="flex items-start gap-4">
                <div
                  className={`shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${
                    confirmDialog.action === "approve"
                      ? "bg-green-100"
                      : "bg-red-100"
                  }`}
                >
                  {confirmDialog.action === "approve" ? (
                    <UserCheck size={24} className="text-green-600" />
                  ) : (
                    <UserX size={24} className="text-red-600" />
                  )}
                </div>

                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {confirmDialog.action === "approve"
                      ? "Approve Agent?"
                      : "Reject Agent?"}
                  </h3>
                  <p className="text-gray-600 text-sm mt-2">
                    {confirmDialog.action === "approve"
                      ? `Are you sure you want to approve ${confirmDialog.agentName}? They will be able to list properties immediately.`
                      : `Are you sure you want to reject ${confirmDialog.agentName}? This action cannot be undone.`}
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-200 px-6 py-4 flex gap-3">
              <button
                onClick={cancelAction}
                className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium transition"
              >
                Cancel
              </button>
              <button
                onClick={confirmAction}
                className={`flex-1 px-4 py-2 text-white rounded-lg font-medium transition ${
                  confirmDialog.action === "approve"
                    ? "bg-green-600 hover:bg-green-700"
                    : "bg-red-600 hover:bg-red-700"
                }`}
              >
                {confirmDialog.action === "approve" ? "Approve" : "Reject"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteConfirmDialog.isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="p-6">
              <div className="flex items-start gap-4">
                <div className="shrink-0 w-12 h-12 rounded-full flex items-center justify-center bg-red-100">
                  <Trash2 size={24} className="text-red-600" />
                </div>

                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {deleteConfirmDialog.type === "bulk"
                      ? `Delete ${deleteConfirmDialog.count} Agents?`
                      : "Delete Agent?"}
                  </h3>
                  <p className="text-gray-600 text-sm mt-2">
                    {deleteConfirmDialog.type === "bulk"
                      ? `Are you sure you want to move ${deleteConfirmDialog.count} agents to Trash? Their properties and associated images will also be moved. You can restore them later or permanently delete them from Trash.`
                      : `Are you sure you want to move ${deleteConfirmDialog.agentName} to Trash? Their properties and associated images will also be moved. You can restore them later or permanently delete them from Trash.`}
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-200 px-6 py-4 flex gap-3">
              <button
                onClick={cancelDelete}
                disabled={isDeleting}
                className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={
                  deleteConfirmDialog.type === "bulk"
                    ? confirmBulkDelete
                    : confirmDelete
                }
                disabled={isDeleting}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-lg font-medium transition flex items-center justify-center gap-2"
              >
                {isDeleting ? (
                  <>
                    <Loader size={16} className="animate-spin" />
                    Deleting...
                  </>
                ) : (
                  "Delete"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
