// @ts-nocheck
"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Trash2,
  Search,
  Filter,
  Mail,
  Phone,
  Calendar,
  AlertCircle,
  Loader,
  RotateCcw,
  Download,
  CheckCircle2,
  ChevronDown,
  Trash,
} from "lucide-react";
import Link from "next/link";

export default function TrashPage() {
  const router = useRouter();

  // Auth & Loading
  const [isAuthenticated, setIsAuthenticated] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Data
  const [deletedAgents, setDeletedAgents] = useState([]);
  const [deletedBuyers, setDeletedBuyers] = useState([]);

  // UI State
  const [activeTab, setActiveTab] = useState("agents"); // 'agents' or 'buyers'
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("recent");
  const [expandedItem, setExpandedItem] = useState(null);
  const [layoutMode, setLayoutMode] = useState("two");

  // Selection State
  const [selectedItems, setSelectedItems] = useState(new Set());

  // Action State
  const [actioningId, setActioningId] = useState(null);
  const [isRestoringBulk, setIsRestoringBulk] = useState(false);
  const [isDeletingBulk, setIsDeletingBulk] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);

  // Confirmation Dialogs
  const [restoreConfirmDialog, setRestoreConfirmDialog] = useState({
    isOpen: false,
    itemId: null,
    itemName: "",
    type: null, // 'single' or 'bulk'
    count: 0,
  });

  const [deleteConfirmDialog, setDeleteConfirmDialog] = useState({
    isOpen: false,
    itemId: null,
    itemName: "",
    type: null, // 'single' or 'bulk'
    count: 0,
  });

  // ============ AUTHENTICATION & DATA FETCH ============

  useEffect(() => {
    const checkAuthAndFetch = async () => {
      try {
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

        // Fetch trash items
        const trashRes = await fetch("/api/admin/trash", {
          credentials: "include",
        });

        if (!trashRes.ok) {
          throw new Error("Failed to fetch trash items");
        }

        const trashData = await trashRes.json();
        setDeletedAgents(trashData.agents || []);
        setDeletedBuyers(trashData.buyers || []);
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

  const currentItems = activeTab === "agents" ? deletedAgents : deletedBuyers;

  const filteredItems = useMemo(() => {
    return currentItems.filter((item) => {
      const matchesSearch =
        item.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.phone?.includes(searchQuery);

      return matchesSearch;
    });
  }, [currentItems, searchQuery]);

  const sortedItems = useMemo(() => {
    const sorted = [...filteredItems];

    switch (sortBy) {
      case "name-asc":
        return sorted.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
      case "name-desc":
        return sorted.sort((a, b) => (b.name || "").localeCompare(a.name || ""));
      case "oldest":
        return sorted.sort((a, b) => new Date(a.deletedAt) - new Date(b.deletedAt));
      case "recent":
      default:
        return sorted.sort((a, b) => new Date(b.deletedAt) - new Date(a.deletedAt));
    }
  }, [filteredItems, sortBy]);

  // ============ HANDLERS ============

  const handleRestore = useCallback((itemId, itemName) => {
    setRestoreConfirmDialog({
      isOpen: true,
      itemId,
      itemName,
      type: "single",
      count: 1,
    });
  }, []);

  const confirmRestore = async () => {
    const { itemId } = restoreConfirmDialog;
    if (!itemId) return;

    setActioningId(itemId);
    setRestoreConfirmDialog({ isOpen: false, itemId: null, itemName: "", type: null, count: 0 });

    try {
      const response = await fetch("/api/admin/trash/restore", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId }),
      });

      if (!response.ok) {
        throw new Error("Failed to restore item");
      }

      // Remove from current list
      if (activeTab === "agents") {
        setDeletedAgents((prev) => prev.filter((a) => a._id !== itemId));
      } else {
        setDeletedBuyers((prev) => prev.filter((b) => b._id !== itemId));
      }

      setSelectedItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });

      setSubmitStatus({
        type: "success",
        message: "Item restored successfully!",
      });

      setTimeout(() => setSubmitStatus(null), 3000);
    } catch (err) {
      console.error("Restore error:", err);
      setSubmitStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to restore item",
      });
    } finally {
      setActioningId(null);
    }
  };

  const cancelRestore = () => {
    setRestoreConfirmDialog({
      isOpen: false,
      itemId: null,
      itemName: "",
      type: null,
      count: 0,
    });
  };

  const handleDelete = useCallback((itemId, itemName) => {
    setDeleteConfirmDialog({
      isOpen: true,
      itemId,
      itemName,
      type: "single",
      count: 1,
    });
  }, []);

  const confirmDelete = async () => {
    const { itemId } = deleteConfirmDialog;
    if (!itemId) return;

    setActioningId(itemId);
    setDeleteConfirmDialog({ isOpen: false, itemId: null, itemName: "", type: null, count: 0 });

    try {
      const response = await fetch(`/api/admin/trash/${itemId}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to permanently delete item");
      }

      // Remove from current list
      if (activeTab === "agents") {
        setDeletedAgents((prev) => prev.filter((a) => a._id !== itemId));
      } else {
        setDeletedBuyers((prev) => prev.filter((b) => b._id !== itemId));
      }

      setSelectedItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });

      setSubmitStatus({
        type: "success",
        message: "Item permanently deleted!",
      });

      setTimeout(() => setSubmitStatus(null), 3000);
    } catch (err) {
      console.error("Delete error:", err);
      setSubmitStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to delete item",
      });
    } finally {
      setActioningId(null);
    }
  };

  const cancelDelete = () => {
    setDeleteConfirmDialog({
      isOpen: false,
      itemId: null,
      itemName: "",
      type: null,
      count: 0,
    });
  };

  const handleBulkRestore = async () => {
    if (selectedItems.size === 0) {
      setSubmitStatus({
        type: "error",
        message: "Please select items to restore",
      });
      return;
    }

    setRestoreConfirmDialog({
      isOpen: true,
      itemId: null,
      itemName: "",
      type: "bulk",
      count: selectedItems.size,
    });
  };

  const confirmBulkRestore = async () => {
    const itemIds = Array.from(selectedItems);
    setIsRestoringBulk(true);
    setRestoreConfirmDialog({ isOpen: false, itemId: null, itemName: "", type: null, count: 0 });

    try {
      const response = await fetch("/api/admin/trash/bulk-restore", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemIds }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.details || error.error);
      }

      const data = await response.json();

      // Remove from current list
      if (activeTab === "agents") {
        setDeletedAgents((prev) =>
          prev.filter((a) => !itemIds.includes(a._id))
        );
      } else {
        setDeletedBuyers((prev) =>
          prev.filter((b) => !itemIds.includes(b._id))
        );
      }

      setSelectedItems(new Set());

      setSubmitStatus({
        type: "success",
        message: `${data.restoredCount} items restored successfully!`,
      });

      setTimeout(() => setSubmitStatus(null), 3000);
    } catch (err) {
      console.error("Bulk restore error:", err);
      setSubmitStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to restore items",
      });
    } finally {
      setIsRestoringBulk(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedItems.size === 0) {
      setSubmitStatus({
        type: "error",
        message: "Please select items to delete",
      });
      return;
    }

    setDeleteConfirmDialog({
      isOpen: true,
      itemId: null,
      itemName: "",
      type: "bulk",
      count: selectedItems.size,
    });
  };

  const confirmBulkDelete = async () => {
    const itemIds = Array.from(selectedItems);
    setIsDeletingBulk(true);
    setDeleteConfirmDialog({ isOpen: false, itemId: null, itemName: "", type: null, count: 0 });

    try {
      const response = await fetch("/api/admin/trash/bulk-delete", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemIds }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.details || error.error);
      }

      const data = await response.json();

      // Remove from current list
      if (activeTab === "agents") {
        setDeletedAgents((prev) =>
          prev.filter((a) => !itemIds.includes(a._id))
        );
      } else {
        setDeletedBuyers((prev) =>
          prev.filter((b) => !itemIds.includes(b._id))
        );
      }

      setSelectedItems(new Set());

      setSubmitStatus({
        type: "success",
        message: `${data.deletedCount} items permanently deleted!`,
      });

      setTimeout(() => setSubmitStatus(null), 3000);
    } catch (err) {
      console.error("Bulk delete error:", err);
      setSubmitStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to delete items",
      });
    } finally {
      setIsDeletingBulk(false);
    }
  };

  const toggleSelectItem = (itemId) => {
    setSelectedItems((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  };

  const toggleSelectAll = () => {
    if (selectedItems.size === sortedItems.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(sortedItems.map((item) => item._id)));
    }
  };

  // ============ RENDERING ============

  if (isAuthenticated === null || isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader size={48} className="animate-spin text-red-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading trash...</p>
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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                <Trash2 size={32} className="text-red-600" />
                Trash Bin
              </h1>
              <p className="text-gray-600 mt-1">
                View and manage deleted agents and buyers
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 cursor-pointer hover:shadow-md transition" onClick={() => { setActiveTab("agents"); setSelectedItems(new Set()); }}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Deleted Agents</p>
                <p className={`text-3xl font-bold mt-2 ${activeTab === "agents" ? "text-red-600" : "text-gray-900"}`}>
                  {deletedAgents.length}
                </p>
              </div>
              <Trash size={32} className={activeTab === "agents" ? "text-red-600" : "text-gray-400"} />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 cursor-pointer hover:shadow-md transition" onClick={() => { setActiveTab("buyers"); setSelectedItems(new Set()); }}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Deleted Buyers</p>
                <p className={`text-3xl font-bold mt-2 ${activeTab === "buyers" ? "text-red-600" : "text-gray-900"}`}>
                  {deletedBuyers.length}
                </p>
              </div>
              <Trash size={32} className={activeTab === "buyers" ? "text-red-600" : "text-gray-400"} />
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-8 border-b border-gray-200">
          <button
            onClick={() => {
              setActiveTab("agents");
              setSelectedItems(new Set());
              setSearchQuery("");
            }}
            className={`pb-4 px-4 font-medium transition border-b-2 ${
              activeTab === "agents"
                ? "border-red-600 text-red-600"
                : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
          >
            Deleted Agents ({deletedAgents.length})
          </button>
          <button
            onClick={() => {
              setActiveTab("buyers");
              setSelectedItems(new Set());
              setSearchQuery("");
            }}
            className={`pb-4 px-4 font-medium transition border-b-2 ${
              activeTab === "buyers"
                ? "border-red-600 text-red-600"
                : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
          >
            Deleted Buyers ({deletedBuyers.length})
          </button>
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

            {/* Sort */}
            <div className="relative">
              <Filter size={18} className="absolute left-3 top-3 text-gray-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 appearance-none bg-white"
              >
                <option value="recent">Recently Deleted</option>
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

          <div className="flex gap-2 flex-wrap">
            {/* Bulk Restore Button */}
            {selectedItems.size > 0 && (
              <button
                onClick={handleBulkRestore}
                disabled={isRestoringBulk}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white rounded-lg font-medium transition flex items-center gap-2"
              >
                {isRestoringBulk ? (
                  <Loader size={18} className="animate-spin" />
                ) : (
                  <RotateCcw size={18} />
                )}
                Restore ({selectedItems.size})
              </button>
            )}

            {/* Bulk Delete Button */}
            {selectedItems.size > 0 && (
              <button
                onClick={handleBulkDelete}
                disabled={isDeletingBulk}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-lg font-medium transition flex items-center gap-2"
              >
                {isDeletingBulk ? (
                  <Loader size={18} className="animate-spin" />
                ) : (
                  <Trash2 size={18} />
                )}
                Delete ({selectedItems.size})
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
        {sortedItems.length === 0 && !error && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
            <Trash size={48} className="text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 font-medium mb-2">
              No {activeTab === "agents" ? "deleted agents" : "deleted buyers"} found
            </p>
            <p className="text-gray-500 text-sm">
              {searchQuery
                ? "Try adjusting your search"
                : `No ${activeTab === "agents" ? "agents" : "buyers"} have been deleted yet`}
            </p>
          </div>
        )}

        {/* Items List */}
        <div
          className={`grid gap-4 ${
            layoutMode === "two"
              ? "grid-cols-1 lg:grid-cols-2"
              : "grid-cols-1"
          }`}
        >
          {sortedItems.map((item) => (
            <div
              key={item._id}
              className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition"
            >
              {/* Main Card */}
              <div className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    {/* Checkbox */}
                    <input
                      type="checkbox"
                      checked={selectedItems.has(item._id)}
                      onChange={() => toggleSelectItem(item._id)}
                      className="w-5 h-5 text-red-600 rounded cursor-pointer"
                    />
                    <div className="shrink-0 w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                      <Trash size={20} className="text-red-600" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-semibold text-gray-900 truncate">
                        {item.name}
                      </h3>
                      <div className="flex items-center gap-2 mt-1 flex-wrap text-xs md:text-sm">
                        <div className="flex items-center gap-1 text-gray-600 min-w-0">
                          <Mail size={12} className="shrink-0" />
                          <a href={`mailto:${item.email}`} className="hover:text-red-600 transition truncate">
                            {item.email}
                          </a>
                        </div>

                        {item.phone && (
                          <div className="flex items-center gap-1 text-gray-600 min-w-0">
                            <Phone size={12} className="shrink-0" />
                            <a href={`tel:${item.phone}`} className="hover:text-red-600 transition truncate">
                              {item.phone}
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end shrink-0 text-right">
                    <p className="text-xs text-gray-600">Deleted</p>
                    <p className="text-xs md:text-sm font-medium text-gray-900">
                      {new Date(item.deletedAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {/* Restore Button */}
                    <button
                      onClick={() => handleRestore(item._id, item.name)}
                      disabled={actioningId === item._id}
                      className="text-green-500 hover:text-green-700 hover:bg-green-50 p-2 rounded-lg transition disabled:opacity-50"
                      title="Restore item"
                    >
                      <RotateCcw size={18} />
                    </button>

                    {/* Delete Button */}
                    <button
                      onClick={() => handleDelete(item._id, item.name)}
                      disabled={actioningId === item._id}
                      className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-lg transition disabled:opacity-50"
                      title="Permanently delete item"
                    >
                      <Trash2 size={18} />
                    </button>

                    {/* Expand Button */}
                    <button
                      onClick={() => setExpandedItem(expandedItem === item._id ? null : item._id)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <ChevronDown
                        size={20}
                        className={`transition-transform ${
                          expandedItem === item._id ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Expanded Details */}
              {expandedItem === item._id && (
                <div className="border-t border-gray-200 bg-gray-50 p-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Deletion Info */}
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2 text-sm">
                        Deletion Details
                      </h4>
                      <div className="space-y-1 text-sm">
                        <p className="text-gray-600">
                          <span className="font-medium">Deleted:</span>{" "}
                          {new Date(item.deletedAt).toLocaleString()}
                        </p>
                        <p className="text-gray-600">
                          <span className="font-medium">Created:</span>{" "}
                          {new Date(item.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    {/* Buyer Profile Info */}
                    {activeTab === "buyers" && item.buyerProfile && (
                      <>
                        {item.buyerProfile.interests && item.buyerProfile.interests.length > 0 && (
                          <div>
                            <h4 className="font-semibold text-gray-900 mb-2 text-sm">
                              Property Interests
                            </h4>
                            <div className="flex flex-wrap gap-2">
                              {item.buyerProfile.interests.map((interest, idx) => (
                                <span
                                  key={idx}
                                  className="px-2.5 py-1 bg-red-100 text-red-700 text-xs font-medium rounded-full"
                                >
                                  {interest}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {(item.buyerProfile.minBudget || item.buyerProfile.maxBudget) && (
                          <div>
                            <h4 className="font-semibold text-gray-900 mb-2 text-sm">
                              Budget Range
                            </h4>
                            <p className="text-gray-700 text-sm">
                              {item.buyerProfile.minBudget
                                ? `$${item.buyerProfile.minBudget.toLocaleString()}`
                                : "No minimum"}{" "}
                              -{" "}
                              {item.buyerProfile.maxBudget
                                ? `$${item.buyerProfile.maxBudget.toLocaleString()}`
                                : "No maximum"}
                            </p>
                          </div>
                        )}
                      </>
                    )}

                    {/* Agent Info */}
                    {activeTab === "agents" && (
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-2 text-sm">
                          Verification Status
                        </h4>
                        <p className="text-sm">
                          <span className="font-medium">Status:</span>{" "}
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            item.verificationStatus === "verified"
                              ? "bg-green-100 text-green-700"
                              : item.verificationStatus === "rejected"
                              ? "bg-red-100 text-red-700"
                              : "bg-yellow-100 text-yellow-700"
                          }`}>
                            {item.verificationStatus || "Pending"}
                          </span>
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Restore Confirmation Dialog */}
      {restoreConfirmDialog.isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="p-6">
              <div className="flex items-start gap-4">
                <div className="shrink-0 w-12 h-12 rounded-full flex items-center justify-center bg-green-100">
                  <RotateCcw size={24} className="text-green-600" />
                </div>

                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {restoreConfirmDialog.type === "bulk"
                      ? `Restore ${restoreConfirmDialog.count} Items?`
                      : "Restore Item?"}
                  </h3>
                  <p className="text-gray-600 text-sm mt-2">
                    {restoreConfirmDialog.type === "bulk"
                      ? `Are you sure you want to restore ${restoreConfirmDialog.count} items? They will reappear in their original lists.`
                      : `Are you sure you want to restore ${restoreConfirmDialog.itemName}? It will reappear in the original list.`}
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-200 px-6 py-4 flex gap-3">
              <button
                onClick={restoreConfirmDialog.type === "bulk" ? cancelRestore : cancelRestore}
                disabled={isRestoringBulk}
                className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={restoreConfirmDialog.type === "bulk" ? confirmBulkRestore : confirmRestore}
                disabled={isRestoringBulk}
                className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white rounded-lg font-medium transition flex items-center justify-center gap-2"
              >
                {isRestoringBulk ? (
                  <>
                    <Loader size={16} className="animate-spin" />
                    Restoring...
                  </>
                ) : (
                  "Restore"
                )}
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
                      ? `Permanently Delete ${deleteConfirmDialog.count} Items?`
                      : "Permanently Delete Item?"}
                  </h3>
                  <p className="text-gray-600 text-sm mt-2">
                    {deleteConfirmDialog.type === "bulk"
                      ? `Are you sure you want to permanently delete ${deleteConfirmDialog.count} items? This action cannot be undone.`
                      : `Are you sure you want to permanently delete ${deleteConfirmDialog.itemName}? This action cannot be undone.`}
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-200 px-6 py-4 flex gap-3">
              <button
                onClick={cancelDelete}
                disabled={isDeletingBulk}
                className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={deleteConfirmDialog.type === "bulk" ? confirmBulkDelete : confirmDelete}
                disabled={isDeletingBulk}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-lg font-medium transition flex items-center justify-center gap-2"
              >
                {isDeletingBulk ? (
                  <>
                    <Loader size={16} className="animate-spin" />
                    Deleting...
                  </>
                ) : (
                  "Delete Permanently"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
