// @ts-nocheck
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Users,
  Trash2,
  Eye,
  ArrowLeft,
  AlertCircle,
  Loader,
  ChevronRight,
  RefreshCw,
} from "lucide-react";

export default function AgentsManagementPage() {
  const router = useRouter();

  // Auth & User State
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Agents List State
  const [agents, setAgents] = useState([]);
  const [agentsLoading, setAgentsLoading] = useState(false);
  const [agentsError, setAgentsError] = useState("");
  const [filteredAgents, setFilteredAgents] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  // Delete Confirmation State
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // ============ CHECK AUTH ============

  useEffect(() => {
    const checkAuth = async () => {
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
        await fetchAgents();
      } catch (err) {
        console.error("Auth check failed:", err);
        router.push("/admin/login");
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, [router]);

  // ============ REFETCH ON PAGE FOCUS ============

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        fetchAgents();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  // ============ FETCH AGENTS ============

  const fetchAgents = async () => {
    try {
      setAgentsLoading(true);
      setAgentsError("");

      const res = await fetch("/api/admin/agents", {
        credentials: "include",
      });

      if (!res.ok) {
        throw new Error("Failed to fetch agents");
      }

      const data = await res.json();
      setAgents(data);
      setFilteredAgents(data);
    } catch (err) {
      console.error("Fetch agents error:", err);
      setAgentsError("Failed to load agents");
    } finally {
      setAgentsLoading(false);
    }
  };

  // ============ SEARCH FILTER ============

  useEffect(() => {
    if (!searchTerm) {
      setFilteredAgents(agents);
    } else {
      const filtered = agents.filter(
        (agent) =>
          agent.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          agent.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
          agent.ceaRegistrationNumber?.includes(searchTerm)
      );
      setFilteredAgents(filtered);
    }
  }, [searchTerm, agents]);

  // ============ DELETE AGENT ============

  const handleDeleteAgent = async (id) => {
    try {
      setDeleteLoading(true);

      const res = await fetch(`/api/admin/agents/${id}/delete`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!res.ok) {
        throw new Error("Failed to delete agent");
      }

      // Refresh agents list
      await fetchAgents();
      setDeleteConfirm(null);
    } catch (err) {
      console.error("Delete agent error:", err);
      setAgentsError("Failed to delete agent");
    } finally {
      setDeleteLoading(false);
    }
  };

  // ============ RENDERING ============

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader size={48} className="animate-spin text-red-600 mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Loading agents...</p>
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
                AGENTS MANAGEMENT
              </span>
            </div>

            <Link href="/admin/dashboard">
              <button className="inline-flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition">
                <ArrowLeft size={18} />
                <span className="hidden sm:inline">Back to Dashboard</span>
              </button>
            </Link>

            <button
              onClick={() => fetchAgents()}
              disabled={agentsLoading}
              className="inline-flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition disabled:opacity-50"
              title="Refresh agents list"
            >
              <RefreshCw size={18} className={agentsLoading ? "animate-spin" : ""} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Agents Management</h1>
          <p className="text-gray-600 mt-2">View, verify, and manage registered agents</p>
        </div>

        {/* Error Message */}
        {agentsError && (
          <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
            <AlertCircle size={20} className="text-red-600 flex-shrink-0" />
            <p className="text-red-800">{agentsError}</p>
          </div>
        )}

        {/* Search & Filter */}
        <div className="mb-6 bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <input
            type="text"
            placeholder="Search by name, email, or CEA registration number..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
          />
        </div>

        {/* Agents Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          {agentsLoading ? (
            <div className="p-8 text-center">
              <Loader size={32} className="animate-spin text-red-600 mx-auto mb-4" />
              <p className="text-gray-600">Loading agents...</p>
            </div>
          ) : filteredAgents.length === 0 ? (
            <div className="p-8 text-center">
              <Users size={32} className="text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">
                {agents.length === 0 ? "No agents registered yet" : "No agents match your search"}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                      Name
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                      Email
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                      CEA Registration
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                      Joined
                    </th>
                    <th className="px-6 py-3 text-right text-sm font-semibold text-gray-900">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredAgents.map((agent) => (
                    <tr key={agent._id} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-4">
                        <p className="font-medium text-gray-900">{agent.name}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-gray-600">{agent.email}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-gray-600 text-sm">
                          {agent.ceaRegistrationNumber || "N/A"}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                            agent.verificationStatus === "verified" || agent.isVerified
                              ? "bg-green-100 text-green-800"
                              : agent.verificationStatus === "rejected"
                              ? "bg-red-100 text-red-800"
                              : "bg-yellow-100 text-yellow-800"
                          }`}
                        >
                          {agent.verificationStatus === "verified" || agent.isVerified
                            ? "Verified"
                            : agent.verificationStatus === "rejected"
                            ? "Rejected"
                            : "Pending"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {new Date(agent.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/admin/agents/${agent._id}`}>
                            <button
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                              title="View details"
                            >
                              <Eye size={18} />
                            </button>
                          </Link>
                          <button
                            onClick={() => setDeleteConfirm(agent._id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                            title="Delete agent"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Summary */}
        {!agentsLoading && agents.length > 0 && (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <p className="text-gray-600 text-sm">Total Agents</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">{agents.length}</p>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <p className="text-gray-600 text-sm">Verified</p>
              <p className="text-2xl font-bold text-green-600 mt-2">
                {agents.filter((a) => a.verificationStatus === "verified" || a.isVerified).length}
              </p>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <p className="text-gray-600 text-sm">Pending</p>
              <p className="text-2xl font-bold text-yellow-600 mt-2">
                {agents.filter((a) => !a.verificationStatus || a.verificationStatus === "pending").length}
              </p>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <p className="text-gray-600 text-sm">Rejected</p>
              <p className="text-2xl font-bold text-red-600 mt-2">
                {agents.filter((a) => a.verificationStatus === "rejected").length}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertCircle size={24} className="text-red-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Delete Agent?</h2>
            </div>

            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this agent account? This will also delete all properties listed by this agent. This action cannot be undone.
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                disabled={deleteLoading}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-900 font-medium rounded-lg hover:bg-gray-50 transition disabled:bg-gray-100"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteAgent(deleteConfirm)}
                disabled={deleteLoading}
                className="flex-1 px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
              >
                {deleteLoading && <Loader size={18} className="animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
