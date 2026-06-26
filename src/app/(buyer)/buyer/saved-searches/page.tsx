"use client";

import { useEffect, useState, useRef, FC } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import { Bell, BellOff, Trash2, Plus, Search, X, ChevronDown, ChevronUp } from "lucide-react";
import {
  ALL_DISTRICTS,
  ALL_TENURES,
  ALL_CONDITIONS,
  ALL_FACINGS,
  LISTING_TYPES,
  SAVED_SEARCH_MUST_HAVE,
  SAVED_SEARCH_PROPERTY_TYPE_GROUPS,
} from "@/lib/filterOptions";
import { formTriggerTextClass } from "@/lib/formFieldStyles";
import { ALL_MRT_STATIONS } from "@/lib/mrtStations";
import { savedSearchFiltersToListingsUrl } from "@/lib/savedSearchToListingsUrl";

interface SavedSearchFilters {
  listingType?: string[];
  propertyTypes?: string[];
  districts?: string[];
  priceMin?: number;
  priceMax?: number;
  minBedrooms?: number;
  maxBedrooms?: number;
  tenure?: string[];
  facing?: string[];
  condition?: string[];
  mrt?: string[];
  landSizeMin?: number;
  landSizeMax?: number;
  amenities?: string[];
}

interface SavedSearch {
  _id: string;
  name: string;
  filters: SavedSearchFilters;
  alertEnabled: boolean;
  lastAlertedAt?: string;
  createdAt: string;
}

function filterSummary(f: SavedSearchFilters): string {
  const parts: string[] = [];
  if (f.listingType?.length) parts.push(f.listingType.join(", "));
  if (f.propertyTypes?.length) parts.push(f.propertyTypes.slice(0, 2).join(", ") + (f.propertyTypes.length > 2 ? "…" : ""));
  if (f.districts?.length) parts.push(f.districts.map((d) => d.split(" ")[0]).join(", "));
  if (f.priceMin || f.priceMax) {
    const min = f.priceMin ? `S$${(f.priceMin / 1e6).toFixed(1)}M` : "";
    const max = f.priceMax ? `S$${(f.priceMax / 1e6).toFixed(1)}M` : "";
    parts.push([min, max].filter(Boolean).join(" – "));
  }
  if (f.landSizeMin || f.landSizeMax) {
    const min = f.landSizeMin !== undefined ? f.landSizeMin.toLocaleString("en-US") : "0";
    const max = f.landSizeMax !== undefined ? f.landSizeMax.toLocaleString("en-US") : "∞";
    parts.push(`Land ${min}–${max} sqft`);
  }
  if (f.facing?.length) parts.push(f.facing.join(", "));
  if (f.minBedrooms !== undefined) parts.push(`${f.minBedrooms === 0 ? "Studio" : f.minBedrooms + "+"} bed`);
  if (f.tenure?.length) parts.push(f.tenure.join(", "));
  if (f.amenities?.length) parts.push(f.amenities.join(", "));
  if (f.mrt?.length) parts.push(`Near ${f.mrt[0]}${f.mrt.length > 1 ? ` +${f.mrt.length - 1}` : ""}`);
  return parts.length ? parts.join(" · ") : "All properties";
}

function parseFormattedNumber(value: string): number | undefined {
  const digits = value.replace(/[^\d]/g, "");
  if (!digits) return undefined;
  const n = Number(digits);
  return Number.isFinite(n) ? n : undefined;
}

function formatWithCommas(value: number | undefined): string {
  if (value === undefined) return "";
  return value.toLocaleString("en-US");
}

function getRangeValidationErrors(filters: SavedSearchFilters): {
  price?: string;
  landSize?: string;
} {
  const errors: { price?: string; landSize?: string } = {};
  if (
    filters.priceMin !== undefined &&
    filters.priceMax !== undefined &&
    filters.priceMax <= filters.priceMin
  ) {
    errors.price = "Max price must be greater than min price.";
  }
  if (
    filters.landSizeMin !== undefined &&
    filters.landSizeMax !== undefined &&
    filters.landSizeMax <= filters.landSizeMin
  ) {
    errors.landSize = "Land size max must be greater than land size min.";
  }
  return errors;
}

function hasRangeValidationErrors(filters: SavedSearchFilters): boolean {
  const e = getRangeValidationErrors(filters);
  return !!(e.price || e.landSize);
}

function FormattedNumberInput({
  label,
  value,
  onChange,
  placeholder = "Any",
  invalid = false,
}: {
  label: string;
  value: number | undefined;
  onChange: (val: number | undefined) => void;
  placeholder?: string;
  invalid?: boolean;
}) {
  const [display, setDisplay] = useState("");
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDisplay(value !== undefined ? formatWithCommas(value) : "");
    }
  }, [value, focused]);

  return (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      <input
        type="text"
        inputMode="numeric"
        value={display}
        placeholder={placeholder}
        onFocus={() => {
          setFocused(true);
          setDisplay(value !== undefined ? formatWithCommas(value) : "");
        }}
        onBlur={() => {
          setFocused(false);
          const parsed = parseFormattedNumber(display);
          onChange(parsed);
          setDisplay(parsed !== undefined ? formatWithCommas(parsed) : "");
        }}
        onChange={(e) => {
          const parsed = parseFormattedNumber(e.target.value);
          setDisplay(parsed !== undefined ? formatWithCommas(parsed) : e.target.value.replace(/[^\d,]/g, ""));
          onChange(parsed);
        }}
        className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
          invalid ? "border-red-400 focus:ring-red-200" : "border-gray-300 focus:ring-red-200"
        }`}
      />
    </div>
  );
}

function useClickOutsideToClose(open: boolean, onClose: () => void, ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    function handlePointerDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open, onClose, ref]);
}

function MultiSelect({
  label,
  options,
  selected,
  onChange,
  listMaxHeight = "max-h-40",
}: {
  label: string;
  options: readonly string[] | string[];
  selected: string[];
  onChange: (v: string[]) => void;
  listMaxHeight?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  useClickOutsideToClose(open, () => setOpen(false), containerRef);

  function toggle(val: string) {
    onChange(selected.includes(val) ? selected.filter((v) => v !== val) : [...selected, val]);
  }
  return (
    <div ref={containerRef} className="mb-3">
      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between border border-gray-300 rounded-lg px-3 py-2 bg-white text-sm hover:border-red-400"
      >
        <span className={`min-w-0 flex-1 truncate text-left ${formTriggerTextClass(selected.length > 0)}`}>
          {selected.length === 0 ? "Any" : selected.join(", ")}
        </span>
        {open ? <ChevronUp size={14} className="shrink-0" /> : <ChevronDown size={14} className="shrink-0" />}
      </button>
      {open && (
        <div className={`mt-1 border border-gray-200 rounded-lg bg-white shadow ${listMaxHeight} overflow-y-auto z-20 relative`}>
          {options.map((opt) => (
            <label key={opt} className="flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-red-50 cursor-pointer">
              <input type="checkbox" checked={selected.includes(opt)} onChange={() => toggle(opt)} className="accent-red-600" />
              {opt}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

const DETACHED_BUNGALOW_VARIANTS = ["Detached / Bungalow", "Detached House", "Bungalow House"];

function isPropertyTypeSelected(selected: string[], opt: string): boolean {
  if (opt === "Detached / Bungalow") {
    return selected.some((v) => DETACHED_BUNGALOW_VARIANTS.includes(v));
  }
  return selected.includes(opt);
}

function togglePropertyType(selected: string[], val: string): string[] {
  if (val === "Detached / Bungalow") {
    const hasAny = selected.some((v) => DETACHED_BUNGALOW_VARIANTS.includes(v));
    if (hasAny) {
      return selected.filter((v) => !DETACHED_BUNGALOW_VARIANTS.includes(v));
    }
    return [...selected, "Detached / Bungalow"];
  }
  return selected.includes(val) ? selected.filter((v) => v !== val) : [...selected, val];
}

function formatSelectedPropertyTypes(selected: string[]): string {
  const normalized = selected.map((t) =>
    t === "Detached House" || t === "Bungalow House" ? "Detached / Bungalow" : t
  );
  return [...new Set(normalized)].join(", ");
}

function PropertyTypeMultiSelect({
  selected,
  onChange,
}: {
  selected: string[];
  onChange: (v: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  useClickOutsideToClose(open, () => setOpen(false), containerRef);

  function toggle(val: string) {
    onChange(togglePropertyType(selected, val));
  }

  return (
    <div ref={containerRef} className="mb-3">
      <label className="block text-xs font-medium text-gray-600 mb-1">Property Types</label>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between border border-gray-300 rounded-lg px-3 py-2 bg-white text-sm hover:border-red-400"
      >
        <span className={`min-w-0 flex-1 truncate text-left ${formTriggerTextClass(selected.length > 0)}`}>
          {selected.length === 0 ? "Any" : formatSelectedPropertyTypes(selected)}
        </span>
        {open ? <ChevronUp size={14} className="shrink-0" /> : <ChevronDown size={14} className="shrink-0" />}
      </button>
      {open && (
        <div className="mt-1 border border-gray-200 rounded-lg bg-white shadow max-h-60 overflow-y-auto z-20 relative">
          {SAVED_SEARCH_PROPERTY_TYPE_GROUPS.map((group) => (
            <div key={group.heading}>
              <p className="sticky top-0 z-10 px-3 py-1.5 text-xs font-bold text-gray-500 uppercase tracking-wide bg-gray-50 border-b border-gray-100">
                {group.heading}
              </p>
              {group.types.map((opt) => (
                <label key={opt} className="flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-red-50 cursor-pointer">
                  <input type="checkbox" checked={isPropertyTypeSelected(selected, opt)} onChange={() => toggle(opt)} className="accent-red-600" />
                  {opt}
                </label>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const defaultFilters: SavedSearchFilters = {};

function SavedSearchCriteriaFields({
  filters,
  setFilter,
  toggleListingType,
  rangeErrors,
}: {
  filters: SavedSearchFilters;
  setFilter: <K extends keyof SavedSearchFilters>(key: K, val: SavedSearchFilters[K]) => void;
  toggleListingType: (val: string) => void;
  rangeErrors?: { price?: string; landSize?: string };
}) {
  const priceError = rangeErrors?.price;
  const landSizeError = rangeErrors?.landSize;

  return (
    <>
      <div className="mb-4">
        <label className="block text-xs font-medium text-gray-600 mb-2">For Sale or For Rent</label>
        <div className="flex gap-2">
          {LISTING_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => toggleListingType(t)}
              className={`px-4 py-1.5 rounded-full text-sm border font-medium transition
                ${(filters.listingType ?? []).includes(t)
                  ? "bg-red-600 border-red-600 text-white"
                  : "bg-white border-gray-300 text-gray-600 hover:border-red-400"
                }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <PropertyTypeMultiSelect
        selected={filters.propertyTypes ?? []}
        onChange={(v) => setFilter("propertyTypes", v.length ? v : undefined)}
      />
      <MultiSelect label="Districts" options={ALL_DISTRICTS} selected={filters.districts ?? []} onChange={(v) => setFilter("districts", v.length ? v : undefined)} />
      <MultiSelect label="Tenure" options={ALL_TENURES} selected={filters.tenure ?? []} onChange={(v) => setFilter("tenure", v.length ? v : undefined)} />
      <MultiSelect label="Condition" options={ALL_CONDITIONS} selected={filters.condition ?? []} onChange={(v) => setFilter("condition", v.length ? v : undefined)} />

      <div className="grid grid-cols-2 gap-3 mb-3">
        <FormattedNumberInput
          label="Min Price (S$)"
          value={filters.priceMin}
          onChange={(v) => setFilter("priceMin", v)}
          invalid={!!priceError}
        />
        <FormattedNumberInput
          label="Max Price (S$)"
          value={filters.priceMax}
          onChange={(v) => setFilter("priceMax", v)}
          invalid={!!priceError}
        />
        {priceError && (
          <p className="text-xs text-red-600 col-span-2 -mt-1">{priceError}</p>
        )}
        <FormattedNumberInput
          label="Land Size Min (sqft)"
          value={filters.landSizeMin}
          onChange={(v) => setFilter("landSizeMin", v)}
          invalid={!!landSizeError}
        />
        <FormattedNumberInput
          label="Land Size Max (sqft)"
          value={filters.landSizeMax}
          onChange={(v) => setFilter("landSizeMax", v)}
          invalid={!!landSizeError}
        />
        {landSizeError && (
          <p className="text-xs text-red-600 col-span-2 -mt-1">{landSizeError}</p>
        )}
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Min Bedrooms</label>
          <input type="number" min={0} max={10} value={filters.minBedrooms ?? ""} onChange={(e) => setFilter("minBedrooms", e.target.value ? Number(e.target.value) : undefined)} placeholder="Any" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
        </div>
      </div>

      <MultiSelect label="Facing" options={ALL_FACINGS} selected={filters.facing ?? []} onChange={(v) => setFilter("facing", v.length ? v : undefined)} />
      <MultiSelect label="Must Have Features" options={SAVED_SEARCH_MUST_HAVE} selected={filters.amenities ?? []} onChange={(v) => setFilter("amenities", v.length ? v : undefined)} />
      <MultiSelect label="Near MRT / LRT" options={ALL_MRT_STATIONS} selected={filters.mrt ?? []} onChange={(v) => setFilter("mrt", v.length ? v : undefined)} />
    </>
  );
}

const SavedSearchesPage: FC = () => {
  const { user, loading, isBuyer, isAgent } = useAuth();
  const router = useRouter();
  const [searches, setSearches] = useState<SavedSearch[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newFilters, setNewFilters] = useState<SavedSearchFilters>(defaultFilters);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editFilters, setEditFilters] = useState<SavedSearchFilters>(defaultFilters);
  const [updating, setUpdating] = useState(false);
  const [editFormError, setEditFormError] = useState("");

  useEffect(() => {
    if (!loading && (!user || (!isBuyer && !isAgent))) router.push("/login");
  }, [user, loading, isBuyer, isAgent, router]);

  useEffect(() => {
    if (!user || (!isBuyer && !isAgent)) return;
    fetchSearches();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, isBuyer, isAgent]);

  async function fetchSearches() {
    setFetching(true);
    try {
      const res = await fetch("/api/buyer/saved-searches");
      const d = await res.json();
      if (res.ok) setSearches(d.searches ?? []);
    } catch {
      setError("Failed to load saved searches.");
    } finally {
      setFetching(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) { setFormError("Please enter a name."); return; }
    const rangeErrors = getRangeValidationErrors(newFilters);
    const rangeMsg = [rangeErrors.price, rangeErrors.landSize].filter(Boolean).join(" ");
    if (rangeMsg) { setFormError(rangeMsg); return; }
    setCreating(true);
    setFormError("");
    try {
      const res = await fetch("/api/buyer/saved-searches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), filters: newFilters, alertEnabled: true }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Failed to create");
      setSearches((prev) => [d.search, ...prev]);
      setShowForm(false);
      setNewName("");
      setNewFilters({});
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Failed to create");
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleAlert(id: string, current: boolean) {
    try {
      const res = await fetch(`/api/buyer/saved-searches/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alertEnabled: !current }),
      });
      const d = await res.json();
      if (res.ok) {
        setSearches((prev) => prev.map((s) => (s._id === id ? { ...s, alertEnabled: d.search.alertEnabled } : s)));
      }
    } catch {
      /* swallow */
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this saved search?")) return;
    try {
      await fetch(`/api/buyer/saved-searches/${id}`, { method: "DELETE" });
      setSearches((prev) => prev.filter((s) => s._id !== id));
      if (editingId === id) setEditingId(null);
    } catch {
      /* swallow */
    }
  }

  async function handleUpdate(e: React.FormEvent, id: string) {
    e.preventDefault();
    if (!editName.trim()) {
      setEditFormError("Please enter a name.");
      return;
    }
    const rangeErrors = getRangeValidationErrors(editFilters);
    const rangeMsg = [rangeErrors.price, rangeErrors.landSize].filter(Boolean).join(" ");
    if (rangeMsg) {
      setEditFormError(rangeMsg);
      return;
    }
    setUpdating(true);
    setEditFormError("");
    try {
      const res = await fetch(`/api/buyer/saved-searches/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName.trim(), filters: editFilters }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Failed to update");
      setSearches((prev) =>
        prev.map((s) => (s._id === id ? { ...s, name: d.search.name, filters: d.search.filters } : s))
      );
      setEditingId(null);
    } catch (err: unknown) {
      setEditFormError(err instanceof Error ? err.message : "Failed to update");
    } finally {
      setUpdating(false);
    }
  }

  function startEdit(search: SavedSearch) {
    setShowForm(false);
    setEditingId(search._id);
    setEditName(search.name);
    setEditFilters({ ...search.filters });
    setEditFormError("");
  }

  function cancelEdit() {
    setEditingId(null);
    setEditFormError("");
  }

  function runSearch(filters: SavedSearchFilters) {
    router.push(savedSearchFiltersToListingsUrl(filters));
  }

  function setFilter<K extends keyof SavedSearchFilters>(key: K, val: SavedSearchFilters[K]) {
    setNewFilters((prev) => ({ ...prev, [key]: val }));
  }

  function setEditFilter<K extends keyof SavedSearchFilters>(key: K, val: SavedSearchFilters[K]) {
    setEditFilters((prev) => ({ ...prev, [key]: val }));
  }

  function toggleListingType(val: string) {
    const current = newFilters.listingType ?? [];
    const next = current.includes(val) ? current.filter((v) => v !== val) : [...current, val];
    setFilter("listingType", next.length ? next : undefined);
  }

  function toggleEditListingType(val: string) {
    const current = editFilters.listingType ?? [];
    const next = current.includes(val) ? current.filter((v) => v !== val) : [...current, val];
    setEditFilter("listingType", next.length ? next : undefined);
  }

  if (loading || fetching) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-10">
      <div className="max-w-2xl mx-auto px-4">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
              <Search className="text-red-600" size={22} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Saved Searches</h1>
              <p className="text-sm text-gray-500">Get email alerts when new matches are listed</p>
            </div>
          </div>
          {searches.length < 10 && (
            <button
              onClick={() => {
                setShowForm((v) => {
                  if (!v) setEditingId(null);
                  return !v;
                });
              }}
              className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition"
            >
              {showForm ? <X size={16} /> : <Plus size={16} />}
              {showForm ? "Cancel" : "New Search"}
            </button>
          )}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm mb-4">{error}</div>
        )}

        {showForm && (
          <form onSubmit={handleCreate} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
            <h2 className="text-base font-semibold text-gray-800 mb-4">Create New Saved Search</h2>

            <div className="mb-4">
              <label className="block text-xs font-medium text-gray-600 mb-1">Search Name *</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. 4-bed Freehold near Orchard"
                maxLength={100}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-200"
              />
            </div>

            <SavedSearchCriteriaFields
              filters={newFilters}
              setFilter={setFilter}
              toggleListingType={toggleListingType}
              rangeErrors={getRangeValidationErrors(newFilters)}
            />

            {formError && <p className="text-red-600 text-sm mt-2">{formError}</p>}

            <button
              type="submit"
              disabled={creating || hasRangeValidationErrors(newFilters)}
              className="mt-4 w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-2.5 rounded-xl transition disabled:opacity-50"
            >
              {creating ? "Saving..." : "Save Search & Enable Alerts"}
            </button>
          </form>
        )}

        {searches.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <Search size={40} className="mx-auto mb-3 opacity-40" />
            <p className="text-base font-medium">No saved searches yet</p>
            <p className="text-sm">Create one to start receiving email alerts for new listings.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {searches.map((s) => (
              <div
                key={s._id}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5"
              >
                <div className="flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <button
                        type="button"
                        onClick={() => (editingId === s._id ? cancelEdit() : startEdit(s))}
                        className="font-semibold text-gray-900 truncate text-left hover:text-red-600 hover:underline transition"
                        title="Edit search criteria"
                      >
                        {s.name}
                      </button>
                      {s.alertEnabled ? (
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium shrink-0">Alerts on</span>
                      ) : (
                        <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-medium shrink-0">Alerts off</span>
                      )}
                    </div>
                    {editingId !== s._id && (
                      <>
                        <p className="text-sm text-gray-500 truncate">{filterSummary(s.filters)}</p>
                        {s.lastAlertedAt && (
                          <p className="text-xs text-gray-400 mt-1">
                            Last alerted {new Date(s.lastAlertedAt).toLocaleDateString()}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => runSearch(s.filters)}
                      title="Run this search"
                      className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition"
                    >
                      <Search size={18} />
                    </button>
                    <button
                      onClick={() => handleToggleAlert(s._id, s.alertEnabled)}
                      title={s.alertEnabled ? "Disable alerts" : "Enable alerts"}
                      className={`p-2 rounded-lg transition ${s.alertEnabled ? "bg-green-50 text-green-600 hover:bg-green-100" : "bg-gray-100 text-gray-400 hover:bg-gray-200"}`}
                    >
                      {s.alertEnabled ? <Bell size={18} /> : <BellOff size={18} />}
                    </button>
                    <button
                      onClick={() => handleDelete(s._id)}
                      title="Delete"
                      className="p-2 rounded-lg bg-red-50 text-red-400 hover:bg-red-100 transition"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                {editingId === s._id && (
                  <form onSubmit={(e) => handleUpdate(e, s._id)} className="mt-5 pt-5 border-t border-gray-100">
                    <h3 className="text-sm font-semibold text-gray-800 mb-4">Edit Saved Search</h3>

                    <div className="mb-4">
                      <label className="block text-xs font-medium text-gray-600 mb-1">Search Name *</label>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="e.g. 4-bed Freehold near Orchard"
                        maxLength={100}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-200"
                      />
                    </div>

                    <SavedSearchCriteriaFields
                      filters={editFilters}
                      setFilter={setEditFilter}
                      toggleListingType={toggleEditListingType}
                      rangeErrors={getRangeValidationErrors(editFilters)}
                    />

                    {editFormError && <p className="text-red-600 text-sm mt-2">{editFormError}</p>}

                    <div className="flex gap-3 mt-4">
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="flex-1 border border-gray-300 text-gray-700 font-semibold py-2.5 rounded-xl hover:bg-gray-50 transition"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={updating || hasRangeValidationErrors(editFilters)}
                        className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2.5 rounded-xl transition disabled:opacity-50"
                      >
                        {updating ? "Saving..." : "Save Changes"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ))}
          </div>
        )}

        {searches.length >= 10 && (
          <p className="text-center text-sm text-gray-400 mt-6">
            Maximum of 10 saved searches reached. Delete one to add a new search.
          </p>
        )}
      </div>
    </div>
  );
};

export default SavedSearchesPage;
