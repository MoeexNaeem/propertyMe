// @ts-nocheck
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Users,
  Plus,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Edit2,
  Eye,
  EyeOff,
  Mail,
  Lock,
  Loader,
  X,
  Check,
} from "lucide-react";

export default function SubadminsPage() {
  const router = useRouter();

  // Auth & User State
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Subadmins List State
  const [subadmins, setSubadmins] = useState([]);
  const [subadminsLoading, setSubadminsLoading] = useState(false);
  const [subadminsError, setSubadminsError] = useState("");

  // Create Subadmin Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createSuccess, setCreateSuccess] = useState("");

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
        if (userData.role !== "admin" || userData.adminRole !== "super_admin") {
          router.push("/admin/dashboard");
          return;
        }

        setUser(userData);
        await fetchSubadmins();
      } catch (err) {
        console.error("Auth check failed:", err);
        router.push("/admin/login");
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, [router]);

  // ============ FETCH SUBADMINS ============

  const fetchSubadmins = async () => {
    try {
      setSubadminsLoading(true);
      setSubadminsError("");

      const res = await fetch("/api/admin/subadmins", {
        credentials: "include",
      });

      if (!res.ok) {
        throw new Error("Failed to fetch subadmins");
      }

      const data = await res.json();
      setSubadmins(data);
    } catch (err) {
      console.error("Fetch subadmins error:", err);
      setSubadminsError("Failed to load subadmins");
    } finally {
      setSubadminsLoading(false);
    }
  };

  // ============ CREATE SUBADMIN ============

  const handleCreateChange = (e) => {
    const { name, value } = e.target;
    setCreateForm({
      ...createForm,
      [name]: value,
    });
    setCreateError("");
  };

  const handleCreateSubadmin = async (e) => {
    e.preventDefault();
    setCreateError("");
    setCreateSuccess("");

    // Validation
    if (!createForm.name || !createForm.email || !createForm.password) {
      setCreateError("Please fill in all fields");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(createForm.email)) {
      setCreateError("Please enter a valid email address");
      return;
    }

    if (createForm.password.length < 6) {
      setCreateError("Password must be at least 6 characters");
      return;
    }

    try {
      setCreateLoading(true);

      const res = await fetch("/api/admin/subadmins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: createForm.name,
          email: createForm.email,
          password: createForm.password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setCreateError(data.error || "Failed to create subadmin");
        return;
      }

      setCreateSuccess("Subadmin created successfully!");
      setCreateForm({
        name: "",
        email: "",
        password: "",
      });

      // Refresh subadmins list
      setTimeout(() => {
        setShowCreateModal(false);
        fetchSubadmins();
      }, 1500);
    } catch (err) {
      console.error("Create subadmin error:", err);
      setCreateError("An error occurred. Please try again.");
    } finally {
      setCreateLoading(false);
    }
  };

  // ============ DELETE SUBADMIN ============

  const handleDeleteSubadmin = async (id) => {
    try {
      setDeleteLoading(true);

      const res = await fetch(`/api/admin/subadmins/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!res.ok) {
        throw new Error("Failed to delete subadmin");
      }

      // Refresh subadmins list
      await fetchSubadmins();
      setDeleteConfirm(null);
    } catch (err) {
      console.error("Delete subadmin error:", err);
      setSubadminsError("Failed to delete subadmin");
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
          <p className="text-gray-600 font-medium">Loading subadmins...</p>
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
                SUBADMINS
              </span>
            </div>

            <Link href="/admin/dashboard">
              <button className="inline-flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition">
                <ArrowLeft size={18} />
                <span className="hidden sm:inline">Back to Dashboard</span>
              </button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Subadmins</h1>
            <p className="text-gray-600 mt-2">Manage subadmin accounts</p>
          </div>

          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition"
          >
            <Plus size={20} />
            Create Subadmin
          </button>
        </div>

        {/* Error Message */}
        {subadminsError && (
          <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
            <AlertCircle size={20} className="text-red-600 flex-shrink-0" />
            <p className="text-red-800">{subadminsError}</p>
          </div>
        )}

        {/* Subadmins Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          {subadminsLoading ? (
            <div className="p-8 text-center">
              <Loader size={32} className="animate-spin text-red-600 mx-auto mb-4" />
              <p className="text-gray-600">Loading subadmins...</p>
            </div>
          ) : subadmins.length === 0 ? (
            <div className="p-8 text-center">
              <Users size={32} className="text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No subadmins created yet</p>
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
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                      Created
                    </th>
                    <th className="px-6 py-3 text-right text-sm font-semibold text-gray-900">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {subadmins.map((subadmin) => (
                    <tr key={subadmin._id} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-4">
                        <p className="font-medium text-gray-900">{subadmin.name}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-gray-600">{subadmin.email}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                            subadmin.adminStatus === "active"
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {subadmin.adminStatus === "active"
                            ? "Active"
                            : "Inactive"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {new Date(subadmin.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => setDeleteConfirm(subadmin._id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                          title="Delete subadmin"
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create Subadmin Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Create Subadmin</h2>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setCreateForm({ name: "", email: "", password: "" });
                  setCreateError("");
                  setCreateSuccess("");
                }}
                className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition"
              >
                <X size={20} />
              </button>
            </div>

            {createError && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
                <AlertCircle size={18} className="text-red-600 flex-shrink-0" />
                <p className="text-red-800 text-sm">{createError}</p>
              </div>
            )}

            {createSuccess && (
              <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3">
                <CheckCircle2 size={18} className="text-green-600 flex-shrink-0" />
                <p className="text-green-800 text-sm">{createSuccess}</p>
              </div>
            )}

            <form onSubmit={handleCreateSubadmin} className="space-y-4">
              {/* Name */}
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-900 mb-2">
                  Full Name <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={createForm.name}
                  onChange={handleCreateChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="John Doe"
                  required
                />
              </div>

              {/* Email */}
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-900 mb-2">
                  Email <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <Mail size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={createForm.email}
                    onChange={handleCreateChange}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                    placeholder="admin@example.com"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-900 mb-2">
                  Password <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <Lock size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    value={createForm.password}
                    onChange={handleCreateChange}
                    className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                    placeholder="At least 6 characters"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setCreateForm({ name: "", email: "", password: "" });
                    setCreateError("");
                    setCreateSuccess("");
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-900 font-medium rounded-lg hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createLoading}
                  className="flex-1 px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
                >
                  {createLoading && <Loader size={18} className="animate-spin" />}
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertCircle size={24} className="text-red-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Delete Subadmin?</h2>
            </div>

            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this subadmin account? This action cannot be undone.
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
                onClick={() => handleDeleteSubadmin(deleteConfirm)}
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
