// @ts-nocheck
"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  AlertCircle,
  Loader,
  ChevronDown,
  Home,
  DollarSign,
  Bed,
  Bath,
  Square,
  MapPin,
  Image as ImageIcon,
  User,
  Calendar,
  Clock,
  Zap,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import { isVideoUrl, firstImageUrl } from "@/lib/media";
import Link from "next/link";

const STATUS_CONFIG = {
  pending: {
    color: "bg-yellow-100",
    textColor: "text-yellow-700",
    borderColor: "border-yellow-200",
    icon: <Clock size={20} />,
    label: "Pending Review",
  },
  approved: {
    color: "bg-green-100",
    textColor: "text-green-700",
    borderColor: "border-green-200",
    icon: <CheckCircle2 size={20} />,
    label: "Approved",
  },
  rejected: {
    color: "bg-red-100",
    textColor: "text-red-700",
    borderColor: "border-red-200",
    icon: <XCircle size={20} />,
    label: "Rejected",
  },
};

export default function VerifyPropertiesPage() {
  const router = useRouter();

  // Auth & Loading
  const [isAuthenticated, setIsAuthenticated] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitStatus, setSubmitStatus] = useState(null);

  // Data
  const [properties, setProperties] = useState([]);

  // UI State
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortBy, setSortBy] = useState("recent");
  const [layoutMode, setLayoutMode] = useState("two"); // 'one' | 'two'
  const [expandedProperty, setExpandedProperty] = useState(null);
  const [imageCarouselIndex, setImageCarouselIndex] = useState({});

  // Action State
  const [actioningId, setActioningId] = useState(null);
  const [actionType, setActionType] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    propertyId: null,
    propertyTitle: "",
    action: null,
  });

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

        // Fetch properties
        const propertiesRes = await fetch("/api/admin/properties?status=all", {
          credentials: "include",
        });

        if (!propertiesRes.ok) {
          throw new Error("Failed to fetch properties");
        }

        const propertiesData = await propertiesRes.json();
        setProperties(propertiesData || []);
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

  const filteredProperties = useMemo(() => {
    return properties.filter((property) => {
      const matchesSearch =
        property.propertyTitle?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        property.location?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        property.district?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        property.agentId?.name?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesType =
        filterType === "all" || property.propertyType === filterType;
      const matchesStatus =
        filterStatus === "all" || property.status === filterStatus;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [properties, searchQuery, filterType, filterStatus]);

  const sortedProperties = useMemo(() => {
    const sorted = [...filteredProperties];

    switch (sortBy) {
      case "price-high":
        return sorted.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
      case "price-low":
        return sorted.sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
      case "recent":
        return sorted.sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime()
        );
      case "oldest":
        return sorted.sort(
          (a, b) =>
            new Date(a.createdAt || 0).getTime() -
            new Date(b.createdAt || 0).getTime()
        );
      default:
        return sorted;
    }
  }, [filteredProperties, sortBy]);

  // ============ HANDLERS ============

  const handleAction = useCallback((propertyId, propertyTitle, action) => {
    setConfirmDialog({
      isOpen: true,
      propertyId,
      propertyTitle,
      action,
    });
  }, []);

  const confirmAction = async () => {
    const { propertyId, action } = confirmDialog;

    if (!propertyId || !action) return;

    setActioningId(propertyId);
    setActionType(action);
    setConfirmDialog({
      isOpen: false,
      propertyId: null,
      propertyTitle: "",
      action: null,
    });

    try {
      if (action === "delete") {
        await apiRequest(`/api/admin/properties/${propertyId}`, "DELETE", {});
        setProperties((prevProperties) =>
          prevProperties.filter((p) => p._id !== propertyId)
        );
      } else {
        await apiRequest(`/api/admin/properties/${propertyId}`, "PATCH", {
          action,
        });
        setProperties((prevProperties) =>
          prevProperties.map((p) =>
            p._id === propertyId ? { ...p, status: action } : p
          )
        );
      }

      setSubmitStatus({
        type: "success",
        message:
          action === "approve"
            ? "Property approved successfully!"
            : action === "reject"
              ? "Property rejected successfully!"
              : action === "pending"
                ? "Property moved back to pending!"
                : "Property deleted successfully!",
      });

      setExpandedProperty(null);

      setTimeout(() => {
        setSubmitStatus(null);
      }, 3000);
    } catch (err) {
      console.error("Action error:", err);
      setSubmitStatus({
        type: "error",
        message: err.message || `Failed to ${action} property`,
      });
    } finally {
      setActioningId(null);
      setActionType(null);
    }
  };

  const cancelAction = () => {
    setConfirmDialog({
      isOpen: false,
      propertyId: null,
      propertyTitle: "",
      action: null,
    });
  };

  const handlePrevImage = (propertyId) => {
    setImageCarouselIndex((prev) => ({
      ...prev,
      [propertyId]: Math.max(0, (prev[propertyId] || 0) - 1),
    }));
  };

  const handleNextImage = (propertyId, totalImages) => {
    setImageCarouselIndex((prev) => ({
      ...prev,
      [propertyId]: Math.min(
        totalImages - 1,
        (prev[propertyId] || 0) + 1
      ),
    }));
  };

  // ============ RENDERING ============

  if (isAuthenticated === null || isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader size={48} className="animate-spin text-red-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading properties...</p>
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

  const propertyTypes = [
    ...new Set(properties.map((p) => p.propertyType).filter(Boolean)),
  ].sort();
  const pendingCount = properties.filter((p) => p.status === "pending").length;
  const approvedCount = properties.filter((p) => p.status === "approved").length;
  const rejectedCount = properties.filter((p) => p.status === "rejected").length;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                <Home size={32} className="text-red-600" />
                Property Verification
              </h1>
              <p className="text-gray-600 mt-1">
                Review and manage property listings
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
        {/* Overview Card */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <p className="text-gray-600 text-sm font-medium">Pending Review</p>
              <p className="text-3xl font-bold text-yellow-600 mt-2">
                  {pendingCount}
              </p>
            </div>

            {propertyTypes.length > 0 && (
              <div>
                <p className="text-gray-600 text-sm font-medium">Property Types</p>
                <p className="text-3xl font-bold text-blue-600 mt-2">
                  {propertyTypes.length}
                </p>
              </div>
            )}

            <div>
                <p className="text-gray-600 text-sm font-medium">Approved</p>
                <p className="text-3xl font-bold text-green-600 mt-2">
                  {approvedCount}
              </p>
            </div>

            <div>
                <p className="text-gray-600 text-sm font-medium">Rejected</p>
                <p className="text-3xl font-bold text-red-600 mt-2">
                  {rejectedCount}
              </p>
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
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-3 text-gray-400"
              />
              <input
                type="text"
                placeholder="Search by title, area, district, or agent..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            {/* Filter Type */}
            <div className="relative">
              <Filter size={18} className="absolute left-3 top-3 text-gray-400" />
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 appearance-none bg-white"
              >
                <option value="all">All Types</option>
                {propertyTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort */}
            <div className="relative">
              <Zap size={18} className="absolute left-3 top-3 text-gray-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 appearance-none bg-white"
              >
                <option value="recent">Most Recent</option>
                <option value="oldest">Oldest First</option>
                <option value="price-high">Price (High to Low)</option>
                <option value="price-low">Price (Low to High)</option>
              </select>
            </div>

            {/* Filter Status */}
            <div className="relative">
              <Filter size={18} className="absolute left-3 top-3 text-gray-400" />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 appearance-none bg-white"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
        </div>

        {/* Layout Toggle */}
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
        </div>

        {/* Error State */}
        {error && !isLoading && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <AlertCircle size={48} className="text-red-600 mx-auto mb-4" />
            <p className="text-red-800 font-medium">{error}</p>
          </div>
        )}

        {/* Empty State */}
        {sortedProperties.length === 0 && !error && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
            <Home size={48} className="text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 font-medium mb-2">No properties found</p>
            <p className="text-gray-500 text-sm">
              {searchQuery || filterType !== "all"
                ? "Try adjusting your filters"
                : "Try selecting a different status filter"}
            </p>
          </div>
        )}

        {/* Properties Grid */}
        <div
          className={`grid gap-4 ${
            layoutMode === "two" ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"
          }`}
        >
          {sortedProperties.map((property) => {
            const isExpanded = expandedProperty === property._id;
            const currentImageIndex = imageCarouselIndex[property._id] || 0;
            const hasImages = property.images && property.images.length > 0;

            return (
              <div
                key={property._id}
                className={`bg-white rounded-lg shadow-sm border-l-4 border border-gray-200 overflow-hidden hover:shadow-md transition ${
                  STATUS_CONFIG[property.status]?.borderColor || "border-yellow-200"
                }`}
              >
                {/* Property Card Header */}
                <div
                  className="p-6 cursor-pointer hover:bg-gray-50 transition"
                  onClick={() =>
                    setExpandedProperty(
                      isExpanded ? null : property._id
                    )
                  }
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start gap-4">
                        {/* Thumbnail */}
                        {(() => {
                          const thumb = firstImageUrl(property.images, "");
                          return thumb ? (
                            <img
                              src={thumb}
                              alt={property.propertyTitle}
                              className="w-24 h-24 rounded-lg object-cover border border-gray-200 flex-shrink-0"
                            />
                          ) : null;
                        })()}

                        {/* Property Info */}
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-semibold text-gray-900 truncate">
                            {property.propertyTitle}
                          </h3>

                          <div className="flex items-center gap-2 mt-2 flex-wrap">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                              {property.propertyType}
                            </span>
                            {property.condition && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                {property.condition}
                              </span>
                            )}
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                STATUS_CONFIG[property.status]?.color || "bg-yellow-100"
                              } ${
                                STATUS_CONFIG[property.status]?.textColor || "text-yellow-700"
                              }`}
                            >
                              {STATUS_CONFIG[property.status]?.label || "Pending"}
                            </span>
                          </div>

                          <div className="flex items-center gap-4 mt-3 text-sm text-gray-600 flex-wrap">
                            <div className="flex items-center gap-1">
                              <DollarSign size={16} />
                              <span className="font-semibold text-gray-900">
                                ${(property.price / 1000000).toFixed(2)}M
                              </span>
                            </div>

                            {property.bedrooms && (
                              <div className="flex items-center gap-1">
                                <Bed size={16} />
                                {property.bedrooms} Beds
                              </div>
                            )}

                            {property.bathrooms && (
                              <div className="flex items-center gap-1">
                                <Bath size={16} />
                                {property.bathrooms} Baths
                              </div>
                            )}

                            {property.landSize && (
                              <div className="flex items-center gap-1">
                                <Square size={16} />
                                {property.landSize.toLocaleString()} sqft
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-4 mt-3 text-sm text-gray-600 flex-wrap">
                            {property.district && (
                              <span className="flex items-center gap-1">
                                <MapPin size={16} />
                                {property.district}
                              </span>
                            )}

                            {property.agentId?.name && (
                              <span className="flex items-center gap-1">
                                <User size={16} />
                                {property.agentId.name}
                              </span>
                            )}

                            <span className="flex items-center gap-1">
                              <Calendar size={16} />
                              {new Date(property.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Expand Icon */}
                      <ChevronDown
                        size={20}
                        className={`text-gray-400 transition flex-shrink-0 ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Always-visible moderation actions */}
                <div className="px-6 pb-5 border-t border-gray-100 pt-4">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {property.status !== "approved" && (
                      <button
                        onClick={() =>
                          handleAction(
                            property._id,
                            property.propertyTitle,
                            "approve"
                          )
                        }
                        disabled={actioningId === property._id}
                        className="flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-semibold py-2.5 rounded-lg transition"
                      >
                        {actioningId === property._id &&
                        actionType === "approve" ? (
                          <Loader size={16} className="animate-spin" />
                        ) : (
                          <CheckCircle2 size={16} />
                        )}
                        Approve
                      </button>
                    )}

                    {property.status !== "rejected" && (
                      <button
                        onClick={() =>
                          handleAction(
                            property._id,
                            property.propertyTitle,
                            "reject"
                          )
                        }
                        disabled={actioningId === property._id}
                        className="flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white font-semibold py-2.5 rounded-lg transition"
                      >
                        {actioningId === property._id &&
                        actionType === "reject" ? (
                          <Loader size={16} className="animate-spin" />
                        ) : (
                          <XCircle size={16} />
                        )}
                        Reject
                      </button>
                    )}

                    {property.status !== "pending" && (
                      <button
                        onClick={() =>
                          handleAction(
                            property._id,
                            property.propertyTitle,
                            "pending"
                          )
                        }
                        disabled={actioningId === property._id}
                        className="flex items-center justify-center gap-2 bg-yellow-600 hover:bg-yellow-700 disabled:bg-yellow-400 text-white font-semibold py-2.5 rounded-lg transition"
                      >
                        {actioningId === property._id &&
                        actionType === "pending" ? (
                          <Loader size={16} className="animate-spin" />
                        ) : (
                          <RotateCcw size={16} />
                        )}
                        Revert
                      </button>
                    )}

                    <button
                      onClick={() =>
                        handleAction(
                          property._id,
                          property.propertyTitle,
                          "delete"
                        )
                      }
                      disabled={actioningId === property._id}
                      className="flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-800 disabled:bg-gray-400 text-white font-semibold py-2.5 rounded-lg transition"
                    >
                      {actioningId === property._id &&
                      actionType === "delete" ? (
                        <Loader size={16} className="animate-spin" />
                      ) : (
                        <Trash2 size={16} />
                      )}
                      Delete
                    </button>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="border-t border-gray-200 bg-gray-50 p-6">
                    {/* Images Carousel */}
                    {hasImages && (
                      <div className="mb-6">
                        <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                          <ImageIcon size={18} />
                          Property Images ({property.images.length})
                        </h4>
                        <div className="relative bg-gray-200 rounded-lg overflow-hidden">
                          {isVideoUrl(property.images[currentImageIndex]) ? (
                            <video
                              src={property.images[currentImageIndex]}
                              controls
                              className="w-full h-96 object-cover bg-black"
                            />
                          ) : (
                            <img
                              src={property.images[currentImageIndex]}
                              alt={`Property image ${currentImageIndex + 1}`}
                              className="w-full h-96 object-cover"
                            />
                          )}

                          {property.images.length > 1 && (
                            <>
                              <button
                                onClick={() => handlePrevImage(property._id)}
                                className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition"
                                aria-label="Previous image"
                              >
                                ‹
                              </button>
                              <button
                                onClick={() =>
                                  handleNextImage(
                                    property._id,
                                    property.images.length
                                  )
                                }
                                className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition"
                                aria-label="Next image"
                              >
                                ›
                              </button>

                              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
                                {currentImageIndex + 1} / {property.images.length}
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Property Details Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      {/* Left Column */}
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Property Title
                          </label>
                          <p className="text-gray-900">{property.propertyTitle}</p>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Price (SGD)
                          </label>
                          <p className="text-gray-900 font-semibold">
                            ${property.price.toLocaleString()}
                          </p>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Property Type
                          </label>
                          <p className="text-gray-900">{property.propertyType}</p>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Condition
                          </label>
                          <p className="text-gray-900">{property.condition || "Not specified"}</p>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Tenure
                          </label>
                          <p className="text-gray-900">{property.tenure || "Not specified"}</p>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Bedrooms
                          </label>
                          <p className="text-gray-900">{property.bedrooms || "Not specified"}</p>
                        </div>
                      </div>

                      {/* Right Column */}
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Bathrooms
                          </label>
                          <p className="text-gray-900">{property.bathrooms || "Not specified"}</p>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Land Size (sqft)
                          </label>
                          <p className="text-gray-900">
                            {property.landSize
                              ? property.landSize.toLocaleString()
                              : "Not specified"}
                          </p>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Facing
                          </label>
                          <p className="text-gray-900">{property.facing || "Not specified"}</p>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            District
                          </label>
                          <p className="text-gray-900">{property.district || "Not specified"}</p>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Nearest MRT
                          </label>
                          <p className="text-gray-900">
                            {Array.isArray(property.nearMrt)
                              ? property.nearMrt.join(", ")
                              : property.nearMrt || "Not specified"}
                          </p>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Amenities
                          </label>
                          <div className="flex flex-wrap gap-2">
                            {property.amenities && property.amenities.length > 0 ? (
                              property.amenities.map((amenity) => (
                                <span
                                  key={amenity}
                                  className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800"
                                >
                                  {amenity}
                                </span>
                              ))
                            ) : (
                              <p className="text-gray-500 text-sm">None specified</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Address & Agent Info */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6 p-4 bg-white rounded-lg border border-gray-200">
                      <div>
                        <h4 className="text-sm font-semibold text-gray-700 mb-3">
                          Address
                        </h4>
                        <p className="text-gray-600 text-sm">
                          {property.houseNumber} {property.streetName}
                        </p>
                        {property.location && (
                          <p className="text-gray-600 text-sm">{property.location}</p>
                        )}
                        {property.district && (
                          <p className="text-gray-600 text-sm">{property.district}</p>
                        )}
                      </div>

                      <div>
                        <h4 className="text-sm font-semibold text-gray-700 mb-3">
                          Agent Information
                        </h4>
                        <p className="text-gray-900 font-medium">
                          {property.agentId?.name}
                        </p>
                        <p className="text-gray-600 text-sm">{property.agentId?.email}</p>
                        <p className="text-gray-600 text-sm">{property.agentId?.phone}</p>
                      </div>
                    </div>

                    {/* Description */}
                    {property.description && (
                      <div className="mb-6 p-4 bg-white rounded-lg border border-gray-200">
                        <h4 className="text-sm font-semibold text-gray-700 mb-2">
                          Description
                        </h4>
                        <p className="text-gray-600 text-sm leading-relaxed">
                          {property.description}
                        </p>
                      </div>
                    )}

                    {/* Property Metadata */}
                    <div className="mb-6 p-4 bg-white rounded-lg border border-gray-200">
                      <div className="flex items-center justify-between mb-4">
                        {property.locationIntelStatus && (
                          <span
                            className={`text-xs px-2 py-1 rounded-full ${
                              property.locationIntelStatus === "ok"
                                ? "bg-green-100 text-green-700"
                                : property.locationIntelStatus === "failed"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-gray-100 text-gray-500"
                            }`}
                          >
                            Location Intel: {property.locationIntelStatus}
                          </span>
                        )}

                        {(property.locationIntelStatus === "failed" ||
                          property.locationIntelStatus === "skipped") && (
                          <button
                            onClick={async () => {
                              try {
                                await fetch(`/api/admin/properties/${property._id}`, {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ action: "retry-intel" }),
                                  credentials: "include",
                                });
                                window.location.reload();
                              } catch (err) {
                                console.error("Retry intel failed:", err);
                              }
                            }}
                            className="text-xs px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
                          >
                            Retry Intel
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-gray-600">Submitted</p>
                          <p className="text-gray-900 font-medium">
                            {new Date(property.createdAt).toLocaleDateString("en-US", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-600">Co-broke</p>
                          <p className="text-gray-900 font-medium">
                            {property.openToCobroke ? "Yes" : "No"}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-600">Status</p>
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              STATUS_CONFIG[property.status]?.color || "bg-yellow-100"
                            } ${
                              STATUS_CONFIG[property.status]?.textColor || "text-yellow-700"
                            }`}
                          >
                            {STATUS_CONFIG[property.status]?.label || "Pending"}
                          </span>
                        </div>
                        <div>
                          <p className="text-gray-600">Images</p>
                          <p className="text-gray-900 font-medium">
                            {property.images?.length || 0}
                          </p>
                        </div>
                      </div>
                    </div>

                  </div>
                )}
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
                  className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${
                    confirmDialog.action === "approve"
                      ? "bg-green-100"
                      : confirmDialog.action === "reject"
                        ? "bg-red-100"
                        : confirmDialog.action === "pending"
                          ? "bg-yellow-100"
                          : "bg-gray-100"
                  }`}
                >
                  {confirmDialog.action === "approve" ? (
                    <CheckCircle2 size={24} className="text-green-600" />
                  ) : confirmDialog.action === "pending" ? (
                    <RotateCcw size={24} className="text-yellow-600" />
                  ) : confirmDialog.action === "delete" ? (
                    <Trash2 size={24} className="text-gray-700" />
                  ) : (
                    <XCircle size={24} className="text-red-600" />
                  )}
                </div>

                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {confirmDialog.action === "approve"
                      ? "Approve Property?"
                      : confirmDialog.action === "reject"
                        ? "Reject Property?"
                        : confirmDialog.action === "pending"
                          ? "Revert to Pending?"
                          : "Delete Property?"}
                  </h3>
                  <p className="text-gray-600 text-sm mt-2">
                    {confirmDialog.action === "approve"
                      ? `Are you sure you want to approve "${confirmDialog.propertyTitle}"? It will be published immediately.`
                      : confirmDialog.action === "reject"
                        ? `Are you sure you want to reject "${confirmDialog.propertyTitle}"?`
                        : confirmDialog.action === "pending"
                          ? `Move "${confirmDialog.propertyTitle}" back to pending review?`
                          : `Delete "${confirmDialog.propertyTitle}" permanently?`}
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
                    : confirmDialog.action === "reject"
                      ? "bg-red-600 hover:bg-red-700"
                      : confirmDialog.action === "pending"
                        ? "bg-yellow-600 hover:bg-yellow-700"
                        : "bg-gray-700 hover:bg-gray-800"
                }`}
              >
                {confirmDialog.action === "approve"
                  ? "Approve"
                  : confirmDialog.action === "reject"
                    ? "Reject"
                    : confirmDialog.action === "pending"
                      ? "Revert"
                      : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}