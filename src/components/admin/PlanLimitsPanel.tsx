"use client";

import { useState, useEffect, FormEvent, ReactNode } from "react";
import { AlertCircle, CheckCircle2, Loader } from "lucide-react";

interface PlanLimitsState {
  starter: string | number;
  standard: string | number;
  pro: string;
}

function parseProLimit(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed || /^unlimited$/i.test(trimmed)) return null;
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.floor(n);
}

async function readJsonResponse<T>(res: Response): Promise<T | null> {
  const text = await res.text();
  if (!text.trim()) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

interface PlanLimitsPanelProps {
  /** Optional id for anchor links from dashboard cards */
  id?: string;
  /** Compact layout for dashboard embed */
  compact?: boolean;
}

export function PlanLimitsPanel({ id, compact = false }: PlanLimitsPanelProps): ReactNode {
  const [planLimits, setPlanLimits] = useState<PlanLimitsState>({
    starter: 100,
    standard: 500,
    pro: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const load = async (): Promise<void> => {
      setLoading(true);
      try {
        const res = await fetch("/api/admin/settings/plans", { credentials: "include" });
        const data = await readJsonResponse<{
          limits: { starter: number; standard: number; pro: number | null };
          error?: string;
        }>(res);
        if (res.ok && data?.limits) {
          setPlanLimits({
            starter: data.limits.starter,
            standard: data.limits.standard,
            pro: data.limits.pro === null ? "" : String(data.limits.pro),
          });
        } else if (res.status === 401) {
          setError("Only super admin can manage plan limits.");
        } else {
          setError(data?.error || "Failed to load plan limits.");
        }
      } catch (err) {
        console.error("Failed to load plan limits:", err);
        setError("Failed to load plan limits.");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const handleSave = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings/plans", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          starter: Number(planLimits.starter),
          standard: Number(planLimits.standard),
          pro: parseProLimit(String(planLimits.pro)),
        }),
      });
      const data = await readJsonResponse<{
        error?: string;
        limits?: { starter: number; standard: number; pro: number | null };
      }>(res);
      if (!res.ok) {
        setError(data?.error || "Failed to update plan limits");
        return;
      }
      if (data?.limits) {
        setPlanLimits({
          starter: data.limits.starter,
          standard: data.limits.standard,
          pro: data.limits.pro === null ? "" : String(data.limits.pro),
        });
      }
      setSuccess("Plan limits updated. New listing caps apply immediately.");
      setTimeout(() => setSuccess(""), 4000);
    } catch (err) {
      console.error("Save plan limits error:", err);
      setError("An error occurred. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      id={id}
      className={`bg-white rounded-lg shadow-sm border border-gray-200 ${compact ? "p-6" : "p-8"}`}
    >
      <h2 className={`font-bold text-gray-900 mb-2 ${compact ? "text-xl" : "text-2xl"}`}>
        Subscription Plan Limits
      </h2>
      <p className="text-gray-600 mb-6 text-sm">
        Maximum active listings per agent plan. Starter is free; Standard and Pro are paid tiers.
        Leave Pro empty for unlimited.
      </p>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
          <AlertCircle size={20} className="text-red-600 shrink-0" />
          <p className="text-red-800 text-sm">{error}</p>
        </div>
      )}
      {success && (
        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3">
          <CheckCircle2 size={20} className="text-green-600 shrink-0" />
          <p className="text-green-800 text-sm">{success}</p>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-gray-500">
          <Loader size={18} className="animate-spin" />
          Loading plan limits…
        </div>
      ) : (
        <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              Starter (free)
            </label>
            <input
              type="number"
              min={1}
              value={planLimits.starter}
              onChange={(e) =>
                setPlanLimits({ ...planLimits, starter: e.target.value })
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
            />
            <p className="text-xs text-gray-500 mt-1">Max listings</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              Standard
            </label>
            <input
              type="number"
              min={1}
              value={planLimits.standard}
              onChange={(e) =>
                setPlanLimits({ ...planLimits, standard: e.target.value })
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
            />
            <p className="text-xs text-gray-500 mt-1">Max listings</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              Pro
            </label>
            <input
              type="number"
              min={0}
              value={planLimits.pro}
              onChange={(e) => setPlanLimits({ ...planLimits, pro: e.target.value })}
              placeholder="Unlimited"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
            />
            <p className="text-xs text-gray-500 mt-1">Empty or 0 = unlimited</p>
          </div>
          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition disabled:bg-gray-400 inline-flex items-center gap-2"
            >
              {saving && <Loader size={18} className="animate-spin" />}
              Save Plan Limits
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
