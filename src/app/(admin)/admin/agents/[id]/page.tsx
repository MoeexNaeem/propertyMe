// @ts-nocheck
"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { firstImageUrl } from "@/lib/media";
import {
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Loader,
  Trash2,
  Mail,
  Phone,
  Building2,
  Calendar,
  Hash,
  Image,
} from "lucide-react";

export default function AgentDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const agentId = params.id;

  // State
  const [agent, setAgent] = useState(null);
  const [properties, setProperties] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletePropertyConfirm, setDeletePropertyConfirm] = useState(null);
  const [deletePropertyLoading, setDeletePropertyLoading] = useState(false);
  const [leadActivity, setLeadActivity] = useState({
    whatsapp: 0,
    phone: 0,
    email: 0,
    contactForm: 0,
    total: 0,
  });

  // ============ FETCH AGENT DETAILS ============

  useEffect(() => {
    const fetchAgentDetails = async () => {
      try {
        const res = await fetch(`/api/admin/agents/${agentId}`, {
          credentials: "include",
        });

        if (!res.ok) {
          throw new Error("Failed to fetch agent details");
        }

        const data = await res.json();
        setAgent(data.agent);
        setProperties(data.properties || []);
      } catch (err) {
        console.error("Fetch agent error:", err);
        setError("Failed to load agent details");
      } finally {
        setIsLoading(false);
      }
    };

    if (agentId) {
      fetchAgentDetails();
    }
  }, [agentId]);

  useEffect(() => {
    const loadLeadAnalytics = async () => {
      try {
        const res = await fetch("/api/admin/analytics/leads", {
          credentials: "include",
        });
        if (!res.ok) return;
        const data = await res.json();
        const rows = data.leads || [];
        const row = rows.find((r) => String(r._id) === String(agentId));
        if (!row?.events) {
          setLeadActivity({
            whatsapp: 0,
            phone: 0,
            email: 0,
            contactForm: 0,
            total: 0,
          });
          return;
        }
        const counts = {
          whatsapp: 0,
          phone: 0,
          email: 0,
          contactForm: 0,
          total: 0,
        };
        for (const ev of row.events) {
          counts.total += ev.count;
          if (ev.eventType === "whatsapp_click") counts.whatsapp += ev.count;
          if (ev.eventType === "phone_click") counts.phone += ev.count;
          if (ev.eventType === "email_click") counts.email += ev.count;
          if (ev.eventType === "contact_form") counts.contactForm += ev.count;
        }
        setLeadActivity(counts);
      } catch (err) {
        console.error("Lead analytics error:", err);
      }
    };
    if (agentId) loadLeadAnalytics();
  }, [agentId]);

  // ============ DELETE PROPERTY ============

  const handleDeleteProperty = async (propertyId) => {
    try {
      setDeletePropertyLoading(true);

      const res = await fetch(`/api/admin/properties/${propertyId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          reason: "Removed by admin",
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to delete property");
      }

      // Update properties list
      setProperties(properties.filter((p) => p._id !== propertyId));
      setDeletePropertyConfirm(null);
    } catch (err) {
      console.error("Delete property error:", err);
      setError("Failed to delete property");
    } finally {
      setDeletePropertyLoading(false);
    }
  };

  // ============ RENDERING ============

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader size={48} className="animate-spin text-red-600 mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Loading agent details...</p>
        </div>
      </div>
    );
  }

  if (!agent) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle size={48} className="text-red-600 mx-auto mb-4" />
          <p className="text-gray-600">Agent not found</p>
          <Link href="/admin/agents">
            <button className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition">
              Back to Agents
            </button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link href="/admin/dashboard">
                <div className="text-2xl font-bold tracking-tight cursor-pointer">
                  SG<span className="text-red-600">Landed</span>
                </div>
              </Link>
              <span className="hidden sm:inline text-xs font-semibold text-red-600 bg-red-50 px-2 py-1 rounded">
                AGENT DETAILS
              </span>
            </div>

            <Link href="/admin/agents">
              <button className="inline-flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition">
                <ArrowLeft size={18} />
                <span className="hidden sm:inline">Back to Agents</span>
              </button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Error Message */}
        {error && (
          <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
            <AlertCircle size={20} className="text-red-600 flex-shrink-0" />
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {/* Agent Info Card */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 mb-8">
          {/* Agent Header */}
          <div className="flex flex-col md:flex-row gap-8 mb-8">
            {/* Profile Image */}
            <div className="flex-shrink-0">
              {agent.profileImage?.url ? (
                <img
                  src={agent.profileImage.url}
                  alt={agent.name}
                  className="w-32 h-32 rounded-lg object-cover"
                />
              ) : (
                <div className="w-32 h-32 rounded-lg bg-gray-200 flex items-center justify-center">
                  <Building2 size={48} className="text-gray-400" />
                </div>
              )}
            </div>

            {/* Agent Details */}
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900 mb-4">{agent.name}</h1>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <p className="text-gray-600 text-sm">Email</p>
                  <div className="flex items-center gap-2 text-gray-900 mt-1">
                    <Mail size={16} className="text-gray-400" />
                    <p className="font-medium">{agent.email}</p>
                  </div>
                </div>

                <div>
                  <p className="text-gray-600 text-sm">Phone</p>
                  <div className="flex items-center gap-2 text-gray-900 mt-1">
                    <Phone size={16} className="text-gray-400" />
                    <p className="font-medium">{agent.phone || "N/A"}</p>
                  </div>
                </div>

                <div>
                  <p className="text-gray-600 text-sm">CEA Registration</p>
                  <div className="flex items-center gap-2 text-gray-900 mt-1">
                    <Hash size={16} className="text-gray-400" />
                    <p className="font-medium">
                      {agent.ceaRegistrationNumber || "N/A"}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-gray-600 text-sm">Designation</p>
                  <div className="flex items-center gap-2 text-gray-900 mt-1">
                    <Building2 size={16} className="text-gray-400" />
                    <p className="font-medium">
                      {agent.designation || "Property Agent"}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-gray-600 text-sm">Status</p>
                  <div className="mt-1">
                    <span
                      className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                        agent.isVerified
                          ? "bg-green-100 text-green-800"
                          : "bg-yellow-100 text-yellow-800"
                      }`}
                    >
                      {agent.isVerified ? "Verified" : "Pending"}
                    </span>
                  </div>
                </div>

                <div>
                  <p className="text-gray-600 text-sm">Joined</p>
                  <div className="flex items-center gap-2 text-gray-900 mt-1">
                    <Calendar size={16} className="text-gray-400" />
                    <p className="font-medium">
                      {new Date(agent.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Lead Activity */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Lead Activity</h2>
          <p className="text-sm text-gray-600 mb-6">
            Counts from contact submissions and tracked clicks for this agent.
          </p>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="flex justify-between border-b border-gray-100 pb-2">
              <dt className="text-gray-600">WhatsApp clicks</dt>
              <dd className="font-semibold text-gray-900">{leadActivity.whatsapp}</dd>
            </div>
            <div className="flex justify-between border-b border-gray-100 pb-2">
              <dt className="text-gray-600">Phone clicks</dt>
              <dd className="font-semibold text-gray-900">{leadActivity.phone}</dd>
            </div>
            <div className="flex justify-between border-b border-gray-100 pb-2">
              <dt className="text-gray-600">Email clicks</dt>
              <dd className="font-semibold text-gray-900">{leadActivity.email}</dd>
            </div>
            <div className="flex justify-between border-b border-gray-100 pb-2">
              <dt className="text-gray-600">Contact forms</dt>
              <dd className="font-semibold text-gray-900">{leadActivity.contactForm}</dd>
            </div>
            <div className="flex justify-between sm:col-span-2 pt-2">
              <dt className="text-gray-900 font-semibold">Total leads</dt>
              <dd className="font-bold text-red-600 text-lg">{leadActivity.total}</dd>
            </div>
          </dl>
        </div>

        {/* Properties Section */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            Listings ({properties.length})
          </h2>

          {properties.length === 0 ? (
            <div className="text-center py-8">
              <Image size={32} className="text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No properties listed by this agent</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {properties.map((property) => (
                <div
                  key={property._id}
                  className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition"
                >
                  {/* Property Image */}
                  <div className="relative bg-gray-200 h-48 flex items-center justify-center">
                    {(() => {
                      const thumb = firstImageUrl(property.images, "");
                      return thumb ? (
                        <img
                          src={thumb}
                          alt={property.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Image size={48} className="text-gray-400" />
                      );
                    })()}
                  </div>

                  {/* Property Details */}
                  <div className="p-4">
                    <h3 className="font-bold text-gray-900 text-lg mb-2 line-clamp-2">
                      {property.title}
                    </h3>

                    <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                      {property.description}
                    </p>

                    <div className="space-y-2 text-sm mb-4">
                      <p className="text-gray-700">
                        <span className="font-semibold">Type:</span>{" "}
                        {property.propertyType}
                      </p>
                      <p className="text-gray-700">
                        <span className="font-semibold">Price:</span> SGD $
                        {property.price?.toLocaleString()}
                      </p>
                      <p className="text-gray-700">
                        <span className="font-semibold">Created:</span>{" "}
                        {new Date(property.createdAt).toLocaleDateString()}
                      </p>
                    </div>

                    {/* Actions */}
                    <button
                      onClick={() => setDeletePropertyConfirm(property._id)}
                      className="w-full px-4 py-2 bg-red-50 text-red-600 font-medium rounded-lg hover:bg-red-100 transition flex items-center justify-center gap-2"
                    >
                      <Trash2 size={16} />
                      Delete Property
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Delete Property Confirmation Modal */}
      {deletePropertyConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertCircle size={24} className="text-red-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Delete Property?</h2>
            </div>

            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this property listing? This action cannot be undone.
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => setDeletePropertyConfirm(null)}
                disabled={deletePropertyLoading}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-900 font-medium rounded-lg hover:bg-gray-50 transition disabled:bg-gray-100"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteProperty(deletePropertyConfirm)}
                disabled={deletePropertyLoading}
                className="flex-1 px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
              >
                {deletePropertyLoading && (
                  <Loader size={18} className="animate-spin" />
                )}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
