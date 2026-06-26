"use client";

import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  type ChangeEvent,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  MoreVertical,
  AlertCircle,
  Loader,
  CheckCircle2,
  Home,
  DollarSign,
  MapPin,
  FileSpreadsheet,
} from "lucide-react";
import { firstImageUrl } from "@/lib/media";

// ============ INTERFACES ============

interface Property {
  _id: string;
  propertyTitle: string;
  price: number;
  bedrooms?: number;
  bathrooms?: number;
  landSize?: number;
  propertyType: string;
  condition?: string;
  tenure?: string;
  facing?: string;
  nearMrt?: string;
  district: string;
  location: string;
  houseNumber: string;
  streetName: string;
  amenities?: string[];
  description?: string;
  status: "pending" | "approved" | "rejected";
  agentId: string;
  createdAt: string;
  images?: string[];
}

interface PropertyStatus {
  color: string;
  textColor: string;
  label: string;
}

interface StatusMapping {
  [key: string]: PropertyStatus;
}

interface SubmitStatus {
  type: "success" | "error";
  message: string;
}

interface DeleteConfirmModal {
  isOpen: boolean;
  propertyId: string | null;
  propertyTitle: string;
}

interface BulkDeleteConfirmModal {
  isOpen: boolean;
  count: number;
}

interface Stat {
  label: string;
  value: string | number;
  icon: React.ComponentType<{ size: number }>;
  color: string;
}

interface PropertyMenuProps {
  property: Property;
  openMenu: string | null;
  setOpenMenu: (id: string | null) => void;
  onDelete: (id: string) => void;
  isDeleting: boolean;
}

interface PropertyCardProps {
  property: Property;
  isSelected: boolean;
  onSelect: () => void;
  openMenu: string | null;
  setOpenMenu: (id: string | null) => void;
  onDelete: (id: string) => void;
  isDeleting: boolean;
}

// ============ CONSTANTS ============

const PROPERTY_STATUS: StatusMapping = {
  pending: {
    color: "bg-yellow-100",
    textColor: "text-yellow-700",
    label: "Pending Approval",
  },
  approved: {
    color: "bg-green-100",
    textColor: "text-green-700",
    label: "Approved",
  },
  rejected: {
    color: "bg-red-100",
    textColor: "text-red-700",
    label: "Rejected",
  },
};

// ============ MAIN COMPONENT ============

export default function AgentPropertiesPage(): ReactNode {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [currentAgentId, setCurrentAgentId] = useState<string | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [submitStatus, setSubmitStatus] = useState<SubmitStatus | null>(null);

  // UI State
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("recent");
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [selectedProperties, setSelectedProperties] = useState<Set<string>>(new Set());
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [bulkDeleting, setBulkDeleting] = useState<boolean>(false);
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<DeleteConfirmModal>({
    isOpen: false,
    propertyId: null,
    propertyTitle: "",
  });
  const [isConfirmingDelete, setIsConfirmingDelete] = useState<boolean>(false);
  const [bulkDeleteConfirmModal, setBulkDeleteConfirmModal] = 
    useState<BulkDeleteConfirmModal>({
      isOpen: false,
      count: 0,
    });
  const [isConfirmingBulkDelete, setIsConfirmingBulkDelete] = useState<boolean>(false);
  const importFileRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState<boolean>(false);

  // ============ EFFECTS ============

  // Check authentication and fetch properties
  useEffect((): void => {
    const checkAuthAndFetch = async (): Promise<void> => {
      try {
        // Check auth
        const authRes = await fetch("/api/auth/me", { credentials: "include" });
        if (!authRes.ok) {
          router.push("/login");
          return;
        }

        const user = (await authRes.json()) as { _id: string; role: string };
        if (user.role !== "agent") {
          router.push("/");
          return;
        }

        setIsAuthenticated(true);
        setCurrentAgentId(user._id);

        const propsRes = await fetch(
          `/api/agent/properties?agentId=${user._id}&status=all`,
          { credentials: "include" }
        );

        if (!propsRes.ok) {
          throw new Error("Failed to fetch properties");
        }

        const data = (await propsRes.json()) as { properties: Property[] };
        const agentProperties = (data.properties || []).filter(
          (property: Property): boolean => {
            const ownerId =
              typeof property.agentId === "string"
                ? property.agentId
                : property.agentId != null &&
                    typeof (property.agentId as { toString?: () => string })
                      .toString === "function"
                  ? (property.agentId as { toString: () => string }).toString()
                  : "";
            return ownerId === user._id;
          }
        );
        setProperties(agentProperties);
      } catch (err) {
        console.error("Auth/Fetch error:", err);
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        setIsLoading(false);
      }
    };

    checkAuthAndFetch();
  }, [router]);

  // ============ FILTERING & SORTING ============

  const filteredProperties = useMemo((): Property[] => {
    return properties.filter((p: Property): boolean => {
      const matchesSearch: boolean =
        p.propertyTitle?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.location?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.district?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        false;

      const matchesStatus: boolean =
        filterStatus === "all" || p.status === filterStatus;

      return matchesSearch && matchesStatus;
    });
  }, [properties, searchQuery, filterStatus]);

  const sortedProperties = useMemo((): Property[] => {
    const sorted: Property[] = [...filteredProperties];

    switch (sortBy) {
      case "price-high":
        return sorted.sort((a: Property, b: Property): number => (b.price ?? 0) - (a.price ?? 0));
      case "price-low":
        return sorted.sort((a: Property, b: Property): number => (a.price ?? 0) - (b.price ?? 0));
      case "recent":
        return sorted.sort(
          (a: Property, b: Property): number =>
            new Date(b.createdAt ?? 0).getTime() -
            new Date(a.createdAt ?? 0).getTime()
        );
      default:
        return sorted;
    }
  }, [filteredProperties, sortBy]);

  // ============ HANDLERS ============

  const handleSelectAll = useCallback((): void => {
    if (selectedProperties.size === sortedProperties.length) {
      setSelectedProperties(new Set());
    } else {
      setSelectedProperties(new Set(sortedProperties.map((p: Property): string => p._id)));
    }
  }, [selectedProperties.size, sortedProperties]);

  const togglePropertySelection = useCallback((id: string): void => {
    setSelectedProperties((prev: Set<string>): Set<string> => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  }, []);

  const handleDeleteProperty = useCallback((id: string): void => {
    // Security check: verify property belongs to current agent
    const property = properties.find((p: Property): boolean => p._id === id);
    if (!property || property.agentId !== currentAgentId) {
      setSubmitStatus({
        type: "error",
        message: "Unauthorized: You can only delete your own properties",
      });
      return;
    }

    setDeleteConfirmModal({
      isOpen: true,
      propertyId: id,
      propertyTitle: property.propertyTitle,
    });
  }, [properties, currentAgentId]);

  const confirmDeleteProperty = useCallback(async (): Promise<void> => {
    const { propertyId } = deleteConfirmModal;
    if (!propertyId) return;

    setIsConfirmingDelete(true);
    setDeletingId(propertyId);
    setSubmitStatus(null);

    try {
      const res = await fetch(`/api/agent/properties/${propertyId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        throw new Error("Failed to delete property");
      }

      setProperties((prev: Property[]): Property[] => prev.filter((p: Property): boolean => p._id !== propertyId));
      setSubmitStatus({
        type: "success",
        message: "Property deleted successfully",
      });

      setTimeout((): void => setSubmitStatus(null), 3000);
    } catch (err) {
      console.error("Delete error:", err);
      setSubmitStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to delete property",
      });
    } finally {
      setIsConfirmingDelete(false);
      setDeletingId(null);
      setOpenMenu(null);
      setDeleteConfirmModal({
        isOpen: false,
        propertyId: null,
        propertyTitle: "",
      });
    }
  }, [deleteConfirmModal]);

  const cancelDeleteProperty = useCallback((): void => {
    setDeleteConfirmModal({
      isOpen: false,
      propertyId: null,
      propertyTitle: "",
    });
  }, []);

  const handleBulkDelete = useCallback((): void => {
    // Verify all selected properties belong to current agent
    const unauthorizedProperties: boolean = Array.from(selectedProperties).some(
      (id: string): boolean => {
        const property = properties.find((p: Property): boolean => p._id === id);
        return !property || property.agentId !== currentAgentId;
      }
    );

    if (unauthorizedProperties) {
      setSubmitStatus({
        type: "error",
        message: "Unauthorized: You can only delete your own properties",
      });
      return;
    }

    setBulkDeleteConfirmModal({
      isOpen: true,
      count: selectedProperties.size,
    });
  }, [selectedProperties, properties, currentAgentId]);

  const confirmBulkDelete = useCallback(async (): Promise<void> => {
    setBulkDeleting(true);
    setSubmitStatus(null);
    let successCount: number = 0;
    let failCount: number = 0;

    try {
      for (const id of Array.from(selectedProperties)) {
        try {
          const res = await fetch(`/api/agent/properties/${id}`, {
            method: "DELETE",
          });

          if (res.ok) {
            successCount++;
          } else {
            failCount++;
          }
        } catch (err) {
          failCount++;
        }
      }

      setProperties((prev: Property[]): Property[] =>
        prev.filter((p: Property): boolean => !selectedProperties.has(p._id))
      );
      setSelectedProperties(new Set());

      const message: string =
        failCount === 0
          ? `Successfully deleted ${successCount} ${successCount === 1 ? "property" : "properties"}`
          : `Deleted ${successCount}, failed ${failCount}`;

      setSubmitStatus({
        type: failCount === 0 ? "success" : "error",
        message,
      });

      setTimeout((): void => setSubmitStatus(null), 3000);
    } catch (err) {
      console.error("Bulk delete error:", err);
      setSubmitStatus({
        type: "error",
        message: "Failed to delete properties",
      });
    } finally {
      setBulkDeleting(false);
      setBulkDeleteConfirmModal({
        isOpen: false,
        count: 0,
      });
    }
  }, [selectedProperties]);

  const cancelBulkDelete = useCallback((): void => {
    setBulkDeleteConfirmModal({
      isOpen: false,
      count: 0,
    });
  }, []);

  const downloadImportTemplate = useCallback(async (): Promise<void> => {
    setSubmitStatus(null);
    try {
      const res = await fetch("/api/agent/properties/import/template", {
        credentials: "include",
      });
      if (!res.ok) {
        const data = (await res.json().catch((): Record<string, unknown> => ({}))) as {
          error?: string;
        };
        setSubmitStatus({
          type: "error",
          message: data.error ?? "Could not download template",
        });
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "property-listings-import-template.xlsx";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setSubmitStatus({
        type: "error",
        message: "Could not download template",
      });
    }
  }, []);

  const handleImportExcel = useCallback(
    async (e: ChangeEvent<HTMLInputElement>): Promise<void> => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file || !currentAgentId) return;

      setIsImporting(true);
      setSubmitStatus(null);
      const fd = new FormData();
      fd.append("file", file);

      try {
        const res = await fetch("/api/agent/properties/import", {
          method: "POST",
          body: fd,
          credentials: "include",
        });
        const data = (await res.json().catch((): Record<string, unknown> => ({}))) as {
          error?: string;
          imported?: number;
          skipped?: number;
          row_errors?: { row: number; errors: string[] }[];
        };

        const imp = data.imported ?? 0;
        const skip = data.skipped ?? 0;

        if (!res.ok || imp === 0) {
          const rowHint =
            data.row_errors && data.row_errors.length > 0
              ? ` Row ${data.row_errors[0].row}: ${data.row_errors[0].errors.slice(0, 2).join("; ")}`
              : "";
          setSubmitStatus({
            type: "error",
            message: data.error ?? `No listings were imported.${rowHint}`,
          });
          return;
        }

        setSubmitStatus({
          type: "success",
          message:
            skip > 0
              ? `Imported ${imp} listing(s). ${skip} row(s) skipped.`
              : `Imported ${imp} listing(s).`,
        });
        setTimeout((): void => setSubmitStatus(null), 5000);

        const propsRes = await fetch(
          `/api/agent/properties?agentId=${currentAgentId}&status=all`,
          { credentials: "include" }
        );
        if (!propsRes.ok) return;

        const listData = (await propsRes.json()) as { properties: Property[] };
        const agentProperties = (listData.properties || []).filter(
          (property: Property): boolean => {
            const ownerId =
              typeof property.agentId === "string"
                ? property.agentId
                : property.agentId != null &&
                    typeof (property.agentId as { toString?: () => string })
                      .toString === "function"
                  ? (property.agentId as { toString: () => string }).toString()
                  : "";
            return ownerId === currentAgentId;
          }
        );
        setProperties(agentProperties);
      } catch {
        setSubmitStatus({
          type: "error",
          message: "Import failed. Please try again.",
        });
      } finally {
        setIsImporting(false);
      }
    },
    [currentAgentId]
  );

  // ============ STATS CALCULATION ============

  const stats = useMemo((): Stat[] => {
    return [
      {
        label: "Total Listings",
        value: properties.length,
        icon: Home,
        color: "bg-blue-50 text-blue-600",
      },
      {
        label: "Total Value",
        value: `SGD ${(
          properties.reduce((sum: number, p: Property): number => sum + (p.price ?? 0), 0) / 1000000
        ).toFixed(1)}M`,
        icon: DollarSign,
        color: "bg-purple-50 text-purple-600",
      },
    ];
  }, [properties]);

  // ============ RENDER ============

  if (isAuthenticated === null || isLoading) {
    return (
      <main className="bg-gray-50 min-h-screen flex items-center justify-center py-12">
        <div className="text-center">
          <Loader
            size={40}
            className="animate-spin text-red-600 mx-auto mb-4"
            aria-label="Loading"
          />
          <p className="text-gray-600 font-medium">Loading your properties...</p>
        </div>
      </main>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <main className="bg-gray-50 min-h-screen py-6 md:py-10">
      <div className="max-w-7xl mx-auto px-4 md:px-6 space-y-6 md:space-y-8">
        {/* STATUS ALERT */}
        {submitStatus && (
          <div
            className={`p-4 rounded-lg flex items-start gap-3 ${
              submitStatus.type === "success"
                ? "bg-green-50 border border-green-200"
                : "bg-red-50 border border-red-200"
            }`}
            role="alert"
            aria-live="polite"
            aria-atomic="true"
          >
            {submitStatus.type === "success" ? (
              <CheckCircle2 size={20} className="text-green-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle size={20} className="text-red-600 shrink-0 mt-0.5" />
            )}
            <p
              className={`font-medium ${
                submitStatus.type === "success"
                  ? "text-green-800"
                  : "text-red-800"
              }`}
            >
              {submitStatus.message}
            </p>
          </div>
        )}

        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
              My Listings
            </h1>
            <p className="text-sm md:text-base text-gray-600 mt-1">
              Manage and track all your property listings
            </p>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap gap-3 w-full sm:w-auto sm:justify-end">
            <button
              type="button"
              onClick={downloadImportTemplate}
              className="inline-flex items-center justify-center gap-2 border-2 border-gray-300 bg-white hover:bg-gray-50 text-gray-900 px-4 md:px-5 py-2.5 md:py-3 rounded-lg md:rounded-xl font-semibold transition-colors duration-200"
            >
              <FileSpreadsheet size={18} />
              <span>Download Excel template</span>
            </button>
            <button
              type="button"
              onClick={(): void => importFileRef.current?.click()}
              disabled={isImporting}
              className="inline-flex items-center justify-center gap-2 border-2 border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-gray-900 px-4 md:px-5 py-2.5 md:py-3 rounded-lg md:rounded-xl font-semibold transition-colors duration-200"
            >
              {isImporting ? (
                <>
                  <Loader size={18} className="animate-spin" />
                  <span>Importing...</span>
                </>
              ) : (
                <>
                  <FileSpreadsheet size={18} />
                  <span>Import using Excel</span>
                </>
              )}
            </button>
            <input
              ref={importFileRef}
              type="file"
              accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              className="sr-only"
              aria-hidden
              tabIndex={-1}
              onChange={handleImportExcel}
            />
            <Link
              href="/agent/properties/new"
              className="inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 md:px-6 py-2.5 md:py-3 rounded-lg md:rounded-xl font-semibold transition-colors duration-200 shadow-sm hover:shadow-md"
              style={{ backgroundColor: "#E60023" }}
            >
              <Plus size={18} />
              <span>Add Property</span>
            </Link>
          </div>
        </div>

        {/* STATS */}
        <section
          className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-6"
          aria-label="Property statistics"
        >
          {stats.map((stat: Stat): ReactNode => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="bg-white rounded-lg md:rounded-xl shadow-sm p-4 md:p-6 border border-gray-100"
              >
                <div
                  className={`inline-flex items-center justify-center w-10 h-10 md:w-12 md:h-12 rounded-lg mb-3 ${stat.color}`}
                >
                  <Icon size={20} />
                </div>
                <p className="text-xs md:text-sm text-gray-600 mb-1">
                  {stat.label}
                </p>
                <p className="text-xl md:text-2xl font-bold text-gray-900">
                  {stat.value}
                </p>
              </div>
            );
          })}
        </section>

        {/* CONTROLS */}
        {properties.length > 0 && (
          <section
            className="bg-white rounded-lg md:rounded-xl shadow-sm border border-gray-100 p-4 md:p-6 space-y-4"
            aria-label="Search and filter controls"
          >
            <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
              {/* SEARCH */}
              <div className="flex-1 relative">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  placeholder="Search by title, location, or district..."
                  value={searchQuery}
                  onChange={(e): void => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 md:py-3 border border-gray-300 rounded-lg md:rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-colors"
                  aria-label="Search properties"
                />
              </div>

              {/* FILTER */}
              <select
                value={filterStatus}
                onChange={(e): void => setFilterStatus(e.target.value)}
                className="px-3 md:px-4 py-2.5 md:py-3 border border-gray-300 rounded-lg md:rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-colors bg-white"
                aria-label="Filter by status"
              >
                <option value="all">All Status</option>         
                <option value="rejected">Rejected</option>
              </select>

              {/* SORT */}
              <select
                value={sortBy}
                onChange={(e): void => setSortBy(e.target.value)}
                className="px-3 md:px-4 py-2.5 md:py-3 border border-gray-300 rounded-lg md:rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-colors bg-white"
                aria-label="Sort properties"
              >
                <option value="recent">Recent</option>
                <option value="price-high">Price: High to Low</option>
                <option value="price-low">Price: Low to High</option>
              </select>
            </div>

            {/* BULK ACTIONS */}
            {selectedProperties.size > 0 && (
              <div
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-red-50 border border-red-200 rounded-lg p-3 md:p-4"
                role="status"
                aria-live="polite"
              >
                <span className="text-sm md:text-base font-medium text-red-700">
                  {selectedProperties.size}{" "}
                  {selectedProperties.size === 1 ? "property" : "properties"}{" "}
                  selected
                </span>
                <button
                  onClick={handleBulkDelete}
                  disabled={bulkDeleting}
                  className="inline-flex items-center gap-2 px-3 md:px-4 py-1.5 md:py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
                  style={{ backgroundColor: bulkDeleting ? undefined : "#E60023" }}
                >
                  {bulkDeleting ? (
                    <>
                      <Loader size={16} className="animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 size={16} />
                      Delete Selected
                    </>
                  )}
                </button>
              </div>
            )}
          </section>
        )}

        {/* ERROR STATE */}
        {error && !isLoading && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <AlertCircle size={40} className="text-red-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-red-800 mb-2">
              Failed to Load Properties
            </h3>
            <p className="text-red-700 mb-6">{error}</p>
            <button
              onClick={(): void => window.location.reload()}
              className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
              style={{ backgroundColor: "#E60023" }}
            >
              Try Again
            </button>
          </div>
        )}

        {/* PROPERTIES TABLE/CARDS */}
        {sortedProperties.length > 0 ? (
          <>
            {/* DESKTOP VIEW */}
            <div className="hidden md:block bg-white rounded-xl shadow-sm border border-gray-100 overflow-scroll z-index-0">
              <table className="w-full" role="grid" aria-label="Properties list">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50">
                    <th className="w-12 px-6 py-4">
                      <input
                        type="checkbox"
                        checked={
                          selectedProperties.size === sortedProperties.length &&
                          sortedProperties.length > 0
                        }
                        onChange={handleSelectAll}
                        className="w-4 h-4 rounded cursor-pointer accent-red-600"
                        aria-label="Select all properties"
                      />
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Property
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Location
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Price
                    </th>
                   
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                      Listed Date
                    </th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-gray-900">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {sortedProperties.map((property: Property): ReactNode => (
                    <tr
                      key={property._id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <input
                          type="checkbox"
                          checked={selectedProperties.has(property._id)}
                          onChange={(): void =>
                            togglePropertySelection(property._id)
                          }
                          className="w-4 h-4 rounded cursor-pointer accent-red-600"
                          aria-label={`Select ${property.propertyTitle}`}
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {(() => {
                            const thumb = firstImageUrl(property.images, "");
                            return thumb ? (
                              <img
                                src={thumb}
                                alt={property.propertyTitle}
                                className="w-12 h-12 rounded-lg object-cover"
                                loading="lazy"
                              />
                            ) : null;
                          })()}
                          <div>
                            <p className="font-semibold text-gray-900 line-clamp-1">
                              {property.propertyTitle}
                            </p>
                            <p className="text-xs text-gray-500">
                              ID: {property._id.slice(-8)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-gray-900">
                            {property.district}
                          </p>
                          <p className="text-xs text-gray-500">
                            {property.location || "N/A"}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-semibold text-red-600">
                          SGD {(property.price ?? 0).toLocaleString()}
                        </p>
                      </td>
                     
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {new Date(property.createdAt).toLocaleDateString(
                          "en-US",
                          {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          }
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <PropertyMenu
                          property={property}
                          openMenu={openMenu}
                          setOpenMenu={setOpenMenu}
                          onDelete={handleDeleteProperty}
                          isDeleting={deletingId === property._id}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* MOBILE VIEW */}
            <div className="md:hidden space-y-4">
              {sortedProperties.map((property: Property): ReactNode => (
                <PropertyCard
                  key={property._id}
                  property={property}
                  isSelected={selectedProperties.has(property._id)}
                  onSelect={(): void => togglePropertySelection(property._id)}
                  openMenu={openMenu}
                  setOpenMenu={setOpenMenu}
                  onDelete={handleDeleteProperty}
                  isDeleting={deletingId === property._id}
                />
              ))}
            </div>
          </>
        ) : (
          /* EMPTY STATE */
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 py-12 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
              <Home size={32} className="text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              No properties found
            </h3>
            <p className="text-gray-600 mb-6 max-w-sm mx-auto">
              {searchQuery || filterStatus !== "all"
                ? "Try adjusting your search or filter criteria"
                : "Start by adding your first property listing"}
            </p>
            <Link
              href="/agent/properties/new"
              className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
              style={{ backgroundColor: "#E60023" }}
            >
              <Plus size={18} />
              Add First Property
            </Link>
          </div>
        )}

        {/* PAGINATION INFO */}
        {sortedProperties.length > 0 && (
          <div className="text-center text-sm text-gray-600">
            Showing {sortedProperties.length} of {properties.length} listings
          </div>
        )}

        {/* DELETE CONFIRMATION MODAL - SINGLE */}
        {deleteConfirmModal.isOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-6">
              <div>
                <h3 className="text-xl font-bold text-red-600 mb-2">
                  Delete Property?
                </h3>
                <p className="text-gray-600 mb-3">
                  <span className="font-semibold">{deleteConfirmModal.propertyTitle}</span>
                </p>
                <p className="text-gray-600">
                  This action is permanent and cannot be undone. The property listing will be permanently deleted from your account.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={cancelDeleteProperty}
                  disabled={isConfirmingDelete}
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDeleteProperty}
                  disabled={isConfirmingDelete}
                  className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                  style={{
                    backgroundColor: isConfirmingDelete ? undefined : "#E60023",
                  }}
                >
                  {isConfirmingDelete ? (
                    <>
                      <Loader size={18} className="animate-spin" />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 size={18} />
                      <span>Delete</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* DELETE CONFIRMATION MODAL - BULK */}
        {bulkDeleteConfirmModal.isOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-6">
              <div>
                <h3 className="text-xl font-bold text-red-600 mb-2">
                  Delete {bulkDeleteConfirmModal.count} {bulkDeleteConfirmModal.count === 1 ? "Property" : "Properties"}?
                </h3>
                <p className="text-gray-600">
                  This action is permanent and cannot be undone. All selected properties will be permanently deleted from your account.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={cancelBulkDelete}
                  disabled={bulkDeleting}
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmBulkDelete}
                  disabled={bulkDeleting}
                  className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                  style={{
                    backgroundColor: bulkDeleting ? undefined : "#E60023",
                  }}
                >
                  {bulkDeleting ? (
                    <>
                      <Loader size={18} className="animate-spin" />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 size={18} />
                      <span>Delete All</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

// ============ PROPERTY MENU COMPONENT ============

function PropertyMenu({
  property,
  openMenu,
  setOpenMenu,
  onDelete,
  isDeleting,
}: PropertyMenuProps): ReactNode {
  return (
    <div className="relative">
      <button
        onClick={(): void =>
          setOpenMenu(openMenu === property._id ? null : property._id)
        }
        className="inline-flex items-center justify-center w-10 h-10 rounded-lg hover:bg-gray-100 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
        aria-label={`Menu for ${property.propertyTitle}`}
        aria-haspopup="menu"
        aria-expanded={openMenu === property._id}
      >
        <MoreVertical size={18} className="text-gray-600" />
      </button>

      {openMenu === property._id && (
        <div
          className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg"
          role="menu"
        >
          <Link
            href={`/agent/properties/${property._id}/edit`}
            className="flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-50 transition-colors text-sm font-medium border-b border-gray-100"
            role="menuitem"
          >
            <Edit size={16} />
            Edit
          </Link>

          <button
            disabled={isDeleting}
            onClick={(): void => {
              onDelete(property._id);
              setOpenMenu(null);
            }}
            className="flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 transition-colors text-sm font-medium w-full text-left disabled:opacity-50"
            role="menuitem"
          >
            {isDeleting ? (
              <>
                <Loader size={16} className="animate-spin" />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 size={16} />
                Delete
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

// ============ PROPERTY CARD COMPONENT (MOBILE) ============

function PropertyCard({
  property,
  isSelected,
  onSelect,
  openMenu,
  setOpenMenu,
  onDelete,
  isDeleting,
}: PropertyCardProps): ReactNode {
  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm">
      {/* IMAGE */}
      <div className="relative h-40 bg-gray-200">
        {(() => {
          const thumb = firstImageUrl(property.images, "");
          return thumb ? (
            <img
              src={thumb}
              alt={property.propertyTitle}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : null;
        })()}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={onSelect}
            className="w-5 h-5 rounded cursor-pointer accent-red-600"
            aria-label={`Select ${property.propertyTitle}`}
          />
          <span
            className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
              PROPERTY_STATUS[property.status]?.color || "bg-gray-100 text-gray-700"
            } ${PROPERTY_STATUS[property.status]?.textColor || ""}`}
          >
            {PROPERTY_STATUS[property.status]?.label || property.status}
          </span>
        </div>
      </div>

      {/* CONTENT */}
      <div className="p-4 space-y-3">
        <div>
          <h3 className="font-bold text-gray-900 line-clamp-2">
            {property.propertyTitle}
          </h3>
          <div className="flex items-center gap-1 text-gray-600 text-sm mt-1">
            <MapPin size={14} />
            {property.district}
          </div>
        </div>

        <div className="flex items-center justify-between py-2 border-t border-b border-gray-100">
          <div>
            <p className="text-xs text-gray-500">Price</p>
            <p className="font-bold text-red-600">
              SGD {(property.price ?? 0).toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Beds</p>
            <p className="font-bold text-gray-900">{property.bedrooms ?? "-"}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Size</p>
            <p className="font-bold text-gray-900">
              {property.landSize
                ? `${property.landSize.toLocaleString()} sqft`
                : "-"}
            </p>
          </div>
        </div>

        <div className="flex gap-2 z-index-100">
          <Link
            href={`/agent/properties/${property._id}/edit`}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <Edit size={16} />
            Edit
          </Link>
          <button
            onClick={(): void =>
              setOpenMenu(openMenu === property._id ? null : property._id)
            }
            className="flex items-center justify-center w-10 h-10 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
            aria-label={`Menu for ${property.propertyTitle}`}
          >
            <MoreVertical size={16} className="text-gray-600" />
          </button>
        </div>

        {/* MENU */}
        {openMenu === property._id && (
          <div className="space-y-2 pt-2 border-t border-gray-200">
            <button
              disabled={isDeleting}
              onClick={(): void => {
                onDelete(property._id);
                setOpenMenu(null);
              }}
              className="flex items-center gap-3 px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors text-sm font-medium w-full text-left disabled:opacity-50"
            >
              {isDeleting ? (
                <>
                  <Loader size={16} className="animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 size={16} />
                  Delete
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
