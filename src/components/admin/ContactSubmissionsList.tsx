/**
 * Contact Submissions List Component
 * Displays all contact submissions with filtering and search
 */

"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mail,
  Phone,
  Calendar,
  Search,
  Filter,
  Loader,
  AlertCircle,
  ChevronDown,
  Eye,
  Trash2,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { fetchContactSubmissions } from "@/lib/contact";
import { SubmissionStatus } from "@/lib/types/contact";

interface Submission {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  interest: string;
  message: string;
  status: string;
  eventType?: string;
  createdAt: Date | string;
  agentId?: { name?: string; phone?: string; email?: string } | string;
  propertyId?: { propertyTitle?: string } | string;
}

interface PaginationData {
  submissions: any[];
  total: number;
  page: number;
  pages: number;
}

export default function ContactSubmissionsList() {
  const router = useRouter();
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [pagination, setPagination] = useState<PaginationData>({
    submissions: [],
    total: 0,
    page: 1,
    pages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter States
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // UI States
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Fetch Submissions
  const loadSubmissions = async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await fetchContactSubmissions({
        status: statusFilter === "all" ? undefined : (statusFilter as any),
        search: searchQuery || undefined,
        page: currentPage,
        limit,
      });

      setPagination(data);
      setSubmissions(data.submissions);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load submissions"
      );
      console.error("Load submissions error:", err);
    } finally {
      setLoading(false);
    }
  };

  // Load on mount and when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, searchQuery]);

  useEffect(() => {
    loadSubmissions();
  }, [statusFilter, searchQuery, currentPage, limit]);

  // Handle Delete
  const handleDelete = async (id: string) => {
    if (!deleteId) {
      setDeleteId(id);
      return;
    }

    try {
      setDeleting(true);
      const response = await fetch(`/api/contact-submissions/${id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        throw new Error("Failed to delete submission");
      }

      setSubmissions(submissions.filter((s) => s._id !== id));
      setDeleteId(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete submission"
      );
    } finally {
      setDeleting(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case SubmissionStatus.NEW:
        return <Clock className="w-4 h-4 text-blue-600" />;
      case SubmissionStatus.REVIEWED:
        return <CheckCircle2 className="w-4 h-4 text-yellow-600" />;
      case SubmissionStatus.CONTACTED:
        return <Phone className="w-4 h-4 text-green-600" />;
      case SubmissionStatus.RESOLVED:
        return <CheckCircle2 className="w-4 h-4 text-green-600" />;
      default:
        return <AlertTriangle className="w-4 h-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case SubmissionStatus.NEW:
        return "bg-blue-50 text-blue-700 border-blue-200";
      case SubmissionStatus.REVIEWED:
        return "bg-yellow-50 text-yellow-700 border-yellow-200";
      case SubmissionStatus.CONTACTED:
        return "bg-green-50 text-green-700 border-green-200";
      case SubmissionStatus.RESOLVED:
        return "bg-green-50 text-green-700 border-green-200";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  const formatEventType = (eventType?: string): string => {
    switch (eventType) {
      case "whatsapp_click":
        return "WhatsApp tap";
      case "phone_click":
        return "Phone tap";
      case "email_click":
        return "Email tap";
      case "contact_form":
        return "Contact form";
      default:
        return eventType ?? "—";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Contact Submissions</h1>
        <p className="text-gray-600 mt-2">
          Manage contact forms and tracked agent lead clicks (WhatsApp, phone, email)
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 space-y-4">
        {/* Search & Status */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name, email, or agent mobile..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
            >
              <option value="all">All Statuses</option>
              <option value="new">New</option>
              <option value="reviewed">Reviewed</option>
              <option value="contacted">Contacted</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          {/* Limit */}
          <div>
            <select
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
            >
              <option value={5}>5 per page</option>
              <option value={10}>10 per page</option>
              <option value={20}>20 per page</option>
              <option value={50}>50 per page</option>
            </select>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader className="w-8 h-8 text-red-600 animate-spin" />
        </div>
      ) : submissions.length === 0 ? (
        /* Empty State */
        <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
          <Mail className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 font-medium">No submissions found</p>
          <p className="text-gray-500 text-sm">
            {searchQuery || statusFilter !== "all"
              ? "Try adjusting your filters"
              : "No contact form submissions yet"}
          </p>
        </div>
      ) : (
        <>
          {/* Submissions Table */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Name / Agent
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Contact
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Event
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Interest
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {submissions.map((submission) => (
                    <tr
                      key={submission._id}
                      className="hover:bg-gray-50 transition"
                    >
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">
                        <div>{submission.name}</div>
                        {submission.agentId &&
                        typeof submission.agentId === "object" &&
                        submission.agentId.name ? (
                          <div className="text-xs text-gray-500 mt-1">
                            Agent: {submission.agentId.name}
                            {submission.agentId.phone ? (
                              <span> · {submission.agentId.phone}</span>
                            ) : null}
                          </div>
                        ) : null}
                        {submission.propertyId &&
                        typeof submission.propertyId === "object" &&
                        submission.propertyId.propertyTitle ? (
                          <div className="text-xs text-gray-400 mt-0.5">
                            {submission.propertyId.propertyTitle}
                          </div>
                        ) : null}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <div className="space-y-1">
                          {submission.email &&
                          submission.email !== "tracking@example.com" ? (
                            <div className="flex items-center gap-2 text-gray-600">
                              <Mail className="w-4 h-4" />
                              <a
                                href={`mailto:${submission.email}`}
                                className="hover:text-red-600 break-all"
                              >
                                {submission.email.length > 30
                                  ? `${submission.email.substring(0, 27)}...`
                                  : submission.email}
                              </a>
                            </div>
                          ) : submission.agentId?.phone ? (
                            <div className="flex items-center gap-2 text-gray-600">
                              <Phone className="w-4 h-4" />
                              <span>{submission.agentId.phone}</span>
                            </div>
                          ) : null}
                          {submission.phone && (
                            <div className="flex items-center gap-2 text-gray-600">
                              <Phone className="w-4 h-4" />
                              <a
                                href={`tel:${submission.phone}`}
                                className="hover:text-red-600"
                              >
                                {submission.phone}
                              </a>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {formatEventType(submission.eventType)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {submission.interest}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(submission.status)}
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(
                              submission.status
                            )}`}
                          >
                            {submission.status}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-gray-400" />
                          {new Date(submission.createdAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <div className="flex items-center gap-2">
                          <Link href={`/admin/contact-submissions/${submission._id}`}>
                            <button
                              className="p-2 hover:bg-blue-50 text-blue-600 rounded transition"
                              title="View details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </Link>
                          {deleteId === submission._id ? (
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleDelete(submission._id)}
                                disabled={deleting}
                                className="px-2 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700 disabled:opacity-50"
                              >
                                Confirm
                              </button>
                              <button
                                onClick={() => setDeleteId(null)}
                                className="px-2 py-1 bg-gray-300 text-gray-700 text-xs rounded hover:bg-gray-400"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setDeleteId(submission._id)}
                              className="p-2 hover:bg-red-50 text-red-600 rounded transition"
                              title="Delete submission"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex items-center justify-between py-4">
              <div className="text-sm text-gray-600">
                Showing {(currentPage - 1) * limit + 1} to{" "}
                {Math.min(currentPage * limit, pagination.total)} of{" "}
                {pagination.total} submissions
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() =>
                    setCurrentPage(Math.max(1, currentPage - 1))
                  }
                  disabled={currentPage === 1}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                {Array.from({ length: pagination.pages }, (_, i) => (
                  <button
                    key={i + 1}
                    onClick={() => setCurrentPage(i + 1)}
                    className={`px-3 py-2 rounded-lg border transition ${
                      currentPage === i + 1
                        ? "bg-red-600 text-white border-red-600"
                        : "border-gray-300 hover:bg-gray-50"
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
                <button
                  onClick={() =>
                    setCurrentPage(Math.min(pagination.pages, currentPage + 1))
                  }
                  disabled={currentPage === pagination.pages}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
