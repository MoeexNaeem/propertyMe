/**
 * Contact Submission Viewer Component
 * Displays detailed view of a single submission with status management
 */

"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mail,
  Phone,
  Calendar,
  MapPin,
  AlertCircle,
  ArrowLeft,
  Save,
  Loader,
  Check,
  Clock,
  MessageSquare,
  User,
} from "lucide-react";
import { fetchSubmissionById, updateSubmissionStatus } from "@/lib/contact";
import { SubmissionStatus } from "@/lib/types/contact";

interface Submission {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  interest: string;
  message: string;
  status: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  respondedAt?: Date | string;
  respondedBy?: string;
  notes?: string;
  ipAddress?: string;
  userAgent?: string;
}

interface ContactSubmissionViewerProps {
  submissionId: string;
}

export default function ContactSubmissionViewer({
  submissionId,
}: ContactSubmissionViewerProps) {
  const router = useRouter();
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Form States
  const [newStatus, setNewStatus] = useState<string>("");
  const [notes, setNotes] = useState("");

  // Load Submission
  useEffect(() => {
    const loadSubmission = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await fetchSubmissionById(submissionId);
        setSubmission(data as any);
        setNewStatus(data.status || SubmissionStatus.NEW);
        setNotes(data.notes || "");
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load submission"
        );
        console.error("Load submission error:", err);
      } finally {
        setLoading(false);
      }
    };

    loadSubmission();
  }, [submissionId]);

  // Handle Status Update
  const handleSaveStatus = async () => {
    if (!submission || newStatus === submission.status) {
      return;
    }

    try {
      setSaving(true);
      const updated = await updateSubmissionStatus(
        submission._id,
        newStatus,
        notes
      );
      setSubmission(updated as any);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update submission"
      );
    } finally {
      setSaving(false);
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case SubmissionStatus.NEW:
        return "bg-blue-100 text-blue-800 border-blue-300";
      case SubmissionStatus.REVIEWED:
        return "bg-yellow-100 text-yellow-800 border-yellow-300";
      case SubmissionStatus.CONTACTED:
        return "bg-green-100 text-green-800 border-green-300";
      case SubmissionStatus.RESOLVED:
        return "bg-green-100 text-green-800 border-green-300";
      default:
        return "bg-gray-100 text-gray-800 border-gray-300";
    }
  };

  const getInterestIcon = (interest: string) => {
    switch (interest) {
      case "Buying a property":
        return "🏠";
      case "Selling a property":
        return "💰";
      case "Investment opportunities":
        return "📈";
      default:
        return "💬";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader className="w-8 h-8 text-red-600 animate-spin" />
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-12 h-12 text-red-600 mx-auto mb-4" />
        <p className="text-gray-600">
          {error || "Submission not found"}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/admin/contact-submissions">
          <button className="p-2 hover:bg-gray-100 rounded-lg transition">
            <ArrowLeft className="w-6 h-6 text-gray-600" />
          </button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Submission Details
          </h1>
          <p className="text-gray-600 text-sm mt-1">
            ID: {submission._id}
          </p>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <p className="text-red-800">{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Submission Info */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-6">
            {/* Contact Information */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <User className="w-5 h-5" />
                Contact Information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Full Name</p>
                  <p className="text-lg font-medium text-gray-900">
                    {submission.name}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Email Address</p>
                  <a
                    href={`mailto:${submission.email}`}
                    className="text-lg font-medium text-red-600 hover:text-red-700 break-all"
                  >
                    {submission.email}
                  </a>
                </div>
                {submission.phone && (
                  <>
                    <div>
                      <p className="text-sm text-gray-600">Phone Number</p>
                      <a
                        href={`tel:${submission.phone}`}
                        className="text-lg font-medium text-red-600 hover:text-red-700"
                      >
                        {submission.phone}
                      </a>
                    </div>
                  </>
                )}
                <div>
                  <p className="text-sm text-gray-600">Submitted On</p>
                  <div className="flex items-center gap-2 text-gray-900 font-medium">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    {new Date(submission.createdAt).toLocaleString()}
                  </div>
                </div>
              </div>
            </div>

            {/* Interest */}
            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-sm font-semibold text-gray-600 mb-2">
                Interest
              </h3>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 border border-blue-200 rounded-lg">
                <span className="text-lg">
                  {getInterestIcon(submission.interest)}
                </span>
                <p className="font-medium text-blue-900">
                  {submission.interest}
                </p>
              </div>
            </div>

            {/* Message */}
            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-sm font-semibold text-gray-600 mb-3 flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Message
              </h3>
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                  {submission.message}
                </p>
              </div>
            </div>

            {/* Metadata */}
            {(submission.ipAddress || submission.userAgent) && (
              <div className="border-t border-gray-200 pt-6">
                <h3 className="text-sm font-semibold text-gray-600 mb-3">
                  Metadata
                </h3>
                <div className="space-y-2 text-sm text-gray-600">
                  {submission.ipAddress && (
                    <p>
                      <span className="font-medium">IP Address:</span>{" "}
                      {submission.ipAddress}
                    </p>
                  )}
                  {submission.userAgent && (
                    <p>
                      <span className="font-medium">Browser:</span>{" "}
                      <span className="text-xs break-all">
                        {submission.userAgent}
                      </span>
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Status Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Status</h3>

            {/* Current Status */}
            <div>
              <p className="text-sm text-gray-600 mb-2">Current Status</p>
              <div className={`inline-flex items-center px-3 py-1.5 rounded-full border font-medium text-sm ${getStatusBadgeColor(submission.status)}`}>
                {submission.status}
              </div>
            </div>

            {/* Status Update */}
            <div className="border-t border-gray-200 pt-4">
              <p className="text-sm text-gray-600 mb-2">Update Status</p>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                disabled={saving}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600 disabled:opacity-50"
              >
                <option value={SubmissionStatus.NEW}>New</option>
                <option value={SubmissionStatus.REVIEWED}>Reviewed</option>
                <option value={SubmissionStatus.CONTACTED}>Contacted</option>
                <option value={SubmissionStatus.RESOLVED}>Resolved</option>
              </select>
            </div>

            {/* Notes */}
            <div className="border-t border-gray-200 pt-4">
              <p className="text-sm text-gray-600 mb-2">Admin Notes</p>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={saving}
                rows={4}
                placeholder="Add notes for this submission..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600 resize-none disabled:opacity-50"
              />
            </div>

            {/* Save Button */}
            <button
              onClick={handleSaveStatus}
              disabled={
                saving ||
                (newStatus === submission.status && notes === (submission.notes || ""))
              }
              className="w-full flex items-center justify-center gap-2 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition font-medium"
            >
              {saving ? (
                <>
                  <Loader className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Save Changes
                </>
              )}
            </button>

            {/* Response Info */}
            {submission.respondedAt && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm">
                <p className="text-green-900 font-medium">Responded</p>
                <p className="text-green-800 text-xs mt-1">
                  {new Date(submission.respondedAt).toLocaleString()}
                </p>
                {submission.respondedBy && (
                  <p className="text-green-800 text-xs">
                    By: {submission.respondedBy}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
