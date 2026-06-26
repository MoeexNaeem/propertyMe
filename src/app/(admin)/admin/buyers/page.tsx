// @ts-nocheck
"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  Search,
  Filter,
  Mail,
  Phone,
  Calendar,
  AlertCircle,
  Loader,
  MapPin,
  Download,
  Trash2,
  CheckCircle2,
  ChevronDown,
} from "lucide-react";
import Link from "next/link";

export default function BuyersPage() {
  const router = useRouter();

  // Auth & Loading
  const [isAuthenticated, setIsAuthenticated] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Data
  const [buyers, setBuyers] = useState([]);

  // UI State
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("recent");
  const [expandedBuyer, setExpandedBuyer] = useState(null);
  const [layoutMode, setLayoutMode] = useState("two"); // 'one' or 'two' columns

  // Bulk Delete State
  const [selectedBuyers, setSelectedBuyers] = useState(new Set());
  const [deleteConfirmDialog, setDeleteConfirmDialog] = useState({
    isOpen: false,
    buyerId: null,
    buyerName: "",
    type: null, // 'single' or 'bulk'
    count: 0,
  });
  const [isExporting, setIsExporting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);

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

        // Fetch buyers
        const buyersRes = await fetch("/api/admin/buyers", {
          credentials: "include",
        });

        if (!buyersRes.ok) {
          throw new Error("Failed to fetch buyers");
        }

        const buyersData = await buyersRes.json();
        setBuyers(buyersData || []);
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

  const filteredBuyers = useMemo(() => {
    return buyers.filter((buyer) => {
      const matchesSearch =
        buyer.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        buyer.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        buyer.phone?.includes(searchQuery);

      return matchesSearch;
    });
  }, [buyers, searchQuery]);

  const sortedBuyers = useMemo(() => {
    const sorted = [...filteredBuyers];

    switch (sortBy) {
      case "name-asc":
        return sorted.sort((a, b) =>
          (a.name || "").localeCompare(b.name || ""),
        );
      case "name-desc":
        return sorted.sort((a, b) =>
          (b.name || "").localeCompare(a.name || ""),
        );
      case "oldest":
        return sorted.sort(
          (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
        );
      case "recent":
      default:
        return sorted.sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
        );
    }
  }, [filteredBuyers, sortBy]);

  // ============ HANDLERS ============

  // Delete handler
  const handleDeleteBuyer = useCallback((buyerId, buyerName) => {
    setDeleteConfirmDialog({
      isOpen: true,
      buyerId,
      buyerName,
      type: "single",
      count: 1,
    });
  }, []);

  const confirmDelete = async () => {
    const { buyerId } = deleteConfirmDialog;
    if (!buyerId) return;

    setIsDeleting(true);
    setDeleteConfirmDialog({
      isOpen: false,
      buyerId: null,
      buyerName: "",
      type: null,
      count: 0,
    });

    try {
      const response = await fetch(`/api/admin/buyers/${buyerId}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to delete buyer");
      }

      // Remove from UI
      setBuyers((prev) => prev.filter((b) => b._id !== buyerId));
      setSelectedBuyers((prev) => {
        const newSet = new Set(prev);
        newSet.delete(buyerId);
        return newSet;
      });

      setSubmitStatus({
        type: "success",
        message: "Buyer deleted successfully!",
      });

      setTimeout(() => setSubmitStatus(null), 3000);
    } catch (err) {
      console.error("Delete error:", err);
      setSubmitStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to delete buyer",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const cancelDelete = () => {
    setDeleteConfirmDialog({
      isOpen: false,
      buyerId: null,
      buyerName: "",
      type: null,
      count: 0,
    });
  };

  // Export handler
  const handleExport = async () => {
    setIsExporting(true);
    try {
      const response = await fetch("/api/admin/buyers/export", {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to export buyers");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `buyers_export_${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      setSubmitStatus({
        type: "success",
        message: "Buyers exported successfully!",
      });

      setTimeout(() => setSubmitStatus(null), 3000);
    } catch (err) {
      console.error("Export error:", err);
      setSubmitStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to export buyers",
      });
    } finally {
      setIsExporting(false);
    }
  };

  // Bulk delete handler
  const handleBulkDelete = async () => {
    if (selectedBuyers.size === 0) {
      setSubmitStatus({
        type: "error",
        message: "Please select buyers to delete",
      });
      return;
    }

    setDeleteConfirmDialog({
      isOpen: true,
      buyerId: null,
      buyerName: "",
      type: "bulk",
      count: selectedBuyers.size,
    });
  };

  const confirmBulkDelete = async () => {
    const buyerIds = Array.from(selectedBuyers);
    setIsDeleting(true);
    setDeleteConfirmDialog({
      isOpen: false,
      buyerId: null,
      buyerName: "",
      type: null,
      count: 0,
    });

    try {
      const response = await fetch("/api/admin/buyers/bulk-delete", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ buyerIds }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.details || error.error);
      }

      const data = await response.json();

      // Remove from UI
      setBuyers((prev) => prev.filter((b) => !buyerIds.includes(b._id)));
      setSelectedBuyers(new Set());

      setSubmitStatus({
        type: "success",
        message: `${data.deletedCount} buyers deleted successfully!`,
      });

      setTimeout(() => setSubmitStatus(null), 3000);
    } catch (err) {
      console.error("Bulk delete error:", err);
      setSubmitStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to delete buyers",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleSelectBuyer = (buyerId) => {
    setSelectedBuyers((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(buyerId)) {
        newSet.delete(buyerId);
      } else {
        newSet.add(buyerId);
      }
      return newSet;
    });
  };

  const toggleSelectAll = () => {
    if (selectedBuyers.size === sortedBuyers.length) {
      setSelectedBuyers(new Set());
    } else {
      setSelectedBuyers(new Set(sortedBuyers.map((b) => b._id)));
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
          <p className="text-gray-600">Loading buyers...</p>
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
                <Users size={32} className="text-red-600" />
                Buyers Management
              </h1>
              <p className="text-gray-600 mt-1">
                View and manage buyer profiles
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
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">
                  Total Buyers
                </p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {buyers.length}
                </p>
              </div>
              <Users size={32} className="text-blue-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">
                  Active This Month
                </p>
                <p className="text-3xl font-bold text-green-600 mt-2">
                  {
                    buyers.filter((b) => {
                      const created = new Date(b.createdAt);
                      const now = new Date();
                      const monthAgo = new Date(
                        now.getFullYear(),
                        now.getMonth() - 1,
                        now.getDate(),
                      );
                      return created > monthAgo;
                    }).length
                  }
                </p>
              </div>
              <Calendar size={32} className="text-green-500" />
            </div>
          </div>
        </div>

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
              disabled={isExporting || buyers.length === 0}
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
            {selectedBuyers.size > 0 && (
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
                Delete ({selectedBuyers.size})
              </button>
            )}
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

        {/* Error State */}
        {error && !isLoading && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <AlertCircle size={48} className="text-red-600 mx-auto mb-4" />
            <p className="text-red-800 font-medium">{error}</p>
          </div>
        )}

        {/* Empty State */}
        {sortedBuyers.length === 0 && !error && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
            <Users size={48} className="text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 font-medium mb-2">No buyers found</p>
            <p className="text-gray-500 text-sm">
              {searchQuery
                ? "Try adjusting your search"
                : "No buyers have registered yet"}
            </p>
          </div>
        )}

        {/* Buyers List */}
        <div
          className={`grid gap-4 ${
            layoutMode === "two" ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"
          }`}
        >
          {sortedBuyers.map((buyer) => (
            <div
              key={buyer._id}
              className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition"
            >
              {/* Main Card */}
              <div className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    {/* Checkbox */}
                    <input
                      type="checkbox"
                      checked={selectedBuyers.has(buyer._id)}
                      onChange={() => toggleSelectBuyer(buyer._id)}
                      className="w-5 h-5 text-red-600 rounded cursor-pointer"
                    />
                    <div className="shrink-0 w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                      <Users size={20} className="text-red-600" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-semibold text-gray-900 truncate">
                        {buyer.name}
                      </h3>
                      <div className="flex items-center gap-2 mt-1 flex-wrap text-xs md:text-sm">
                        <div className="flex items-center gap-1 text-gray-600 min-w-0">
                          <Mail size={12} className="shrink-0" />
                          <a
                            href={`mailto:${buyer.email}`}
                            className="hover:text-red-600 transition truncate"
                          >
                            {buyer.email}
                          </a>
                        </div>

                        {buyer.phone && (
                          <div className="flex items-center gap-1 text-gray-600 min-w-0">
                            <Phone size={12} className="shrink-0" />
                            <a
                              href={`tel:${buyer.phone}`}
                              className="hover:text-red-600 transition truncate"
                            >
                              {buyer.phone}
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end shrink-0 text-right">
                    <p className="text-xs text-gray-600">Joined</p>
                    <p className="text-xs md:text-sm font-medium text-gray-900">
                      {new Date(buyer.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {/* Delete Button */}
                    <button
                      onClick={() => handleDeleteBuyer(buyer._id, buyer.name)}
                      disabled={isDeleting}
                      className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-lg transition disabled:opacity-50"
                      title="Delete buyer"
                    >
                      <Trash2 size={18} />
                    </button>

                    {/* Expand Button */}
                    <button
                      onClick={() =>
                        setExpandedBuyer(
                          expandedBuyer === buyer._id ? null : buyer._id,
                        )
                      }
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <ChevronDown
                        size={20}
                        className={`transition-transform ${
                          expandedBuyer === buyer._id ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Expanded Details */}
              {expandedBuyer === buyer._id && buyer.buyerProfile && (
                <div className="border-t border-gray-200 bg-gray-50 p-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Interests */}
                    {buyer.buyerProfile.interests &&
                      buyer.buyerProfile.interests.length > 0 && (
                        <div>
                          <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2 text-sm">
                            <MapPin size={16} className="text-red-600" />
                            Property Interests
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {buyer.buyerProfile.interests.map(
                              (interest, idx) => (
                                <span
                                  key={idx}
                                  className="px-2.5 py-1 bg-red-100 text-red-700 text-xs font-medium rounded-full"
                                >
                                  {interest}
                                </span>
                              ),
                            )}
                          </div>
                        </div>
                      )}

                    {/* Budget */}
                    {(buyer.buyerProfile.minBudget ||
                      buyer.buyerProfile.maxBudget) && (
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-2 text-sm">
                          Budget Range
                        </h4>
                        <p className="text-gray-700 text-sm">
                          {buyer.buyerProfile.minBudget
                            ? `$${buyer.buyerProfile.minBudget.toLocaleString()}`
                            : "No minimum"}{" "}
                          -{" "}
                          {buyer.buyerProfile.maxBudget
                            ? `$${buyer.buyerProfile.maxBudget.toLocaleString()}`
                            : "No maximum"}
                        </p>
                      </div>
                    )}

                    {/* Preferred Districts */}
                    {buyer.buyerProfile.preferredDistricts &&
                      buyer.buyerProfile.preferredDistricts.length > 0 && (
                        <div>
                          <h4 className="font-semibold text-gray-900 mb-2 text-sm">
                            Preferred Districts
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {buyer.buyerProfile.preferredDistricts.map(
                              (district, idx) => (
                                <span
                                  key={idx}
                                  className="px-2.5 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded"
                                >
                                  {district}
                                </span>
                              ),
                            )}
                          </div>
                        </div>
                      )}

                    {/* Preferred Property Types */}
                    {buyer.buyerProfile.preferredPropertyTypes &&
                      buyer.buyerProfile.preferredPropertyTypes.length > 0 && (
                        <div>
                          <h4 className="font-semibold text-gray-900 mb-2 text-sm">
                            Preferred Property Types
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {buyer.buyerProfile.preferredPropertyTypes.map(
                              (type, idx) => (
                                <span
                                  key={idx}
                                  className="px-2.5 py-1 bg-green-100 text-green-700 text-xs font-medium rounded"
                                >
                                  {type}
                                </span>
                              ),
                            )}
                          </div>
                        </div>
                      )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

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
                        ? `Delete ${deleteConfirmDialog.count} Buyers?`
                        : "Delete Buyer?"}
                    </h3>
                    <p className="text-gray-600 text-sm mt-2">
                      {deleteConfirmDialog.type === "bulk"
                        ? `Are you sure you want to move ${deleteConfirmDialog.count} buyers to Trash? You can restore them later or permanently delete them from Trash.`
                        : `Are you sure you want to move ${deleteConfirmDialog.buyerName} to Trash? You can restore them later or permanently delete them from Trash.`}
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
    </div>
  );
}
