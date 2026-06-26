"use client";

import { useEffect, useState, FC, Suspense } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter, useSearchParams } from "next/navigation";
import { Sparkles, RotateCcw, Check } from "lucide-react";
import {
  ALL_TENURES,
  ALL_DISTRICTS,
  ALL_CONDITIONS,
  ALL_FACINGS,
  LISTING_TYPES,
  BEDROOM_OPTIONS,
  PARKING_LOT_OPTIONS,
  SEARCH_DURATIONS,
  PROPERTIES_SEEN,
  BUDGET_RANGES,
  MOVE_IN_TIMELINES,
  MUST_HAVE_FEATURES,
  PROPERTY_TYPE_GROUPS,
  LAND_SIZE_PRESETS,
} from "@/lib/filterOptions";

interface BuyerProfile {
  listingType?: string[];
  preferredPropertyTypes?: string[];
  preferredTenure?: string[];
  searchDuration?: string;
  propertiesSeen?: string;
  firstChoiceDistrict?: string;
  secondChoiceDistrict?: string;
  otherPreferredDistricts?: string[];
  minBedrooms?: number;
  preferredCondition?: string[];
  preferredFacing?: string[];
  parkingLots?: string;
  budgetRange?: string;
  minBudget?: number;
  maxBudget?: number;
  moveInTimeline?: string;
  hasAgent?: string;
  landSizeMin?: number;
  landSizeMax?: number;
  needToSell?: string;
  needIPA?: string;
  mustHaveFeatures?: string[];
}

function Pill({
  label,
  active,
  onClick,
  size = "md",
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  size?: "sm" | "md";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border transition-all select-none whitespace-nowrap font-medium
        ${size === "sm" ? "px-2.5 py-1 text-xs" : "px-4 py-1.5 text-sm"}
        ${active
          ? "bg-red-600 border-red-600 text-white shadow-sm"
          : "bg-white border-gray-300 text-gray-600 hover:border-red-400 hover:text-red-600"
        }`}
    >
      {label}
    </button>
  );
}

function FilterRow({
  number,
  label,
  children,
}: {
  number: number | string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-5 py-5 border-b border-gray-100 last:border-0">
      <div className="w-8 shrink-0 pt-1 text-right">
        <span className="text-xs font-bold text-gray-400">{number}</span>
      </div>
      <div className="w-52 shrink-0 pt-1">
        <span className="text-sm font-semibold text-gray-800">{label}</span>
      </div>
      <div className="flex-1 flex flex-wrap gap-2 items-start">{children}</div>
    </div>
  );
}

function DistrictPicker({
  selected,
  onSelect,
}: {
  selected?: string;
  onSelect: (district: string) => void;
}) {
  return (
    <>
      <div className="flex flex-wrap gap-1.5">
        {ALL_DISTRICTS.map((d) => {
          const code = d.split(" ")[0];
          return (
            <button
              key={d}
              type="button"
              onClick={() => onSelect(d)}
              title={d}
              className={`px-2.5 py-1 rounded-full text-xs border font-medium transition-all
                ${selected === d
                  ? "bg-red-600 border-red-600 text-white"
                  : "bg-white border-gray-300 text-gray-600 hover:border-red-400 hover:text-red-600"
                }`}
            >
              {code}
            </button>
          );
        })}
      </div>
      {selected && (
        <p className="w-full text-xs text-gray-400 mt-1">{selected}</p>
      )}
    </>
  );
}

function MultiDistrictPicker({
  selected,
  onChange,
  exclude,
}: {
  selected: string[];
  onChange: (districts: string[]) => void;
  exclude?: string;
}) {
  function toggle(d: string) {
    if (exclude && d === exclude) return;
    onChange(selected.includes(d) ? selected.filter((x) => x !== d) : [...selected, d]);
  }
  return (
    <div className="w-full space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {ALL_DISTRICTS.map((d) => {
          if (exclude && d === exclude) return null;
          const code = d.split(" ")[0];
          const active = selected.includes(d);
          return (
            <button
              key={d}
              type="button"
              onClick={() => toggle(d)}
              title={d}
              className={`px-2.5 py-1 rounded-full text-xs border font-medium transition-all
                ${active
                  ? "bg-red-600 border-red-600 text-white"
                  : "bg-white border-gray-300 text-gray-600 hover:border-red-400 hover:text-red-600"
                }`}
            >
              {code}
            </button>
          );
        })}
      </div>
      {selected.length > 0 && (
        <p className="text-xs text-gray-500">
          {selected.map((d) => d.split(" ")[0]).join(", ")}
        </p>
      )}
    </div>
  );
}

const BuyerProfileContent: FC = () => {
  const { user, loading, isBuyer } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isWelcome = searchParams.get("welcome") === "true";

  const [profile, setProfile] = useState<BuyerProfile>({});
  const [fetching, setFetching] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [landMin, setLandMin] = useState("");
  const [landMax, setLandMax] = useState("");
  const [landSizeConfirmed, setLandSizeConfirmed] = useState(false);
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [budgetConfirmed, setBudgetConfirmed] = useState(false);

  useEffect(() => {
    if (!loading && (!user || !isBuyer)) router.push("/login");
  }, [user, loading, isBuyer, router]);

  useEffect(() => {
    if (!user || !isBuyer) return;
    fetch("/api/buyer/profile")
      .then((r) => r.json())
      .then((d) => {
        const bp = d.profile?.buyerProfile;
        if (bp) {
          const migrated: BuyerProfile = { ...bp };
          if (
            bp.secondChoiceDistrict &&
            !bp.otherPreferredDistricts?.length
          ) {
            migrated.otherPreferredDistricts = [bp.secondChoiceDistrict];
          }
          if (bp.preferredPropertyTypes?.length) {
            migrated.preferredPropertyTypes = bp.preferredPropertyTypes.map(
              (t: string) => (t === "Detached House" ? "Detached / Bungalow" : t),
            );
          }
          setProfile(migrated);
          if (bp.landSizeMin) setLandMin(String(bp.landSizeMin));
          if (bp.landSizeMax) setLandMax(String(bp.landSizeMax));
          const landMatchesPreset = LAND_SIZE_PRESETS.some(
            (preset) =>
              (preset.min ?? undefined) === (bp.landSizeMin ?? undefined) &&
              (preset.max ?? undefined) === (bp.landSizeMax ?? undefined),
          );
          if ((bp.landSizeMin || bp.landSizeMax) && !landMatchesPreset) {
            setLandSizeConfirmed(true);
          }
          if (bp.minBudget) { setBudgetMin(String(bp.minBudget)); setBudgetConfirmed(true); }
          if (bp.maxBudget) { setBudgetMax(String(bp.maxBudget)); setBudgetConfirmed(true); }
        }
      })
      .finally(() => setFetching(false));
  }, [user, isBuyer]);

  function toggle(key: keyof BuyerProfile, val: string) {
    setProfile((p) => {
      const arr = (p[key] as string[] | undefined) ?? [];
      return { ...p, [key]: arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val] };
    });
  }

  function setSingle(key: keyof BuyerProfile, val: string) {
    setProfile((p) => ({ ...p, [key]: p[key] === val ? undefined : val }));
  }

  async function handleSave() {
    setSaving(true);
    const payload: BuyerProfile = {
      ...profile,
      landSizeMin: landSizeConfirmed
        ? landMin
          ? Number(landMin)
          : undefined
        : profile.landSizeMin ?? (landMin ? Number(landMin) : undefined),
      landSizeMax: landSizeConfirmed
        ? landMax
          ? Number(landMax)
          : undefined
        : profile.landSizeMax ?? (landMax ? Number(landMax) : undefined),
      minBudget: budgetMin ? Number(budgetMin) : undefined,
      maxBudget: budgetMax ? Number(budgetMax) : undefined,
    };
    try {
      const res = await fetch("/api/buyer/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setSaved(true);
        if (isWelcome) {
          setTimeout(() => { window.location.href = "/listings"; }, 1000);
        } else {
          setTimeout(() => setSaved(false), 3000);
        }
      }
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    setProfile({});
    setLandMin("");
    setLandMax("");
    setLandSizeConfirmed(false);
    setBudgetMin("");
    setBudgetMax("");
    setBudgetConfirmed(false);
  }

  if (loading || fetching) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600" />
      </div>
    );
  }

  const pt = profile.preferredPropertyTypes ?? [];
  const tenure = profile.preferredTenure ?? [];
  const listing = profile.listingType ?? [];
  const condition = profile.preferredCondition ?? [];
  const facing = profile.preferredFacing ?? [];
  const features = profile.mustHaveFeatures ?? [];

  return (
    <div className="min-h-screen bg-gray-50 py-10">
      <div className="max-w-5xl mx-auto px-4">

        {isWelcome && (
          <div className="bg-gradient-to-r from-red-600 to-rose-500 rounded-2xl p-6 mb-8 text-white shadow-lg">
            <div className="flex items-center gap-3 mb-2">
              <Sparkles size={22} />
              <span className="font-bold text-lg">Welcome to SGLanded!</span>
            </div>
            <p className="text-sm text-red-100">
              Tell us what you&apos;re looking for — we&apos;ll match you with the best listings and alert you
              the moment a perfect property is listed.
            </p>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-8 pt-7 pb-5 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                {isWelcome ? "Tell Us What You're Looking For" : "My Preferences"}
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                Tap to select your options — used to match listings and send alerts.
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-600 transition"
            >
              <RotateCcw size={13} />
              Reset
            </button>
          </div>

          <div className="px-8 py-2">

            <FilterRow number={1} label="For Sale or For Rent">
              {LISTING_TYPES.map((v) => (
                <Pill key={v} label={v} active={listing.includes(v)} onClick={() => toggle("listingType", v)} />
              ))}
            </FilterRow>

            <FilterRow number={2} label="What type of property are you looking for?">
              <div className="w-full space-y-4">
                {PROPERTY_TYPE_GROUPS.map((group) => (
                  <div key={group.heading}>
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">
                      {group.heading}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {group.types.map((v) => (
                        <Pill
                          key={v}
                          label={v}
                          size="sm"
                          active={pt.includes(v)}
                          onClick={() => toggle("preferredPropertyTypes", v)}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </FilterRow>

            <FilterRow number={3} label="Tenure">
              {ALL_TENURES.map((v) => (
                <Pill
                  key={v}
                  label={v.replace("-year Leasehold", "yr").replace(" Leasehold", "")}
                  active={tenure.includes(v)}
                  onClick={() => toggle("preferredTenure", v)}
                />
              ))}
            </FilterRow>

            <FilterRow number={4} label="How long have you been searching?">
              {SEARCH_DURATIONS.map((v) => (
                <Pill key={v} label={v} active={profile.searchDuration === v} onClick={() => setSingle("searchDuration", v)} />
              ))}
            </FilterRow>

            <FilterRow number={5} label="How many properties have you seen?">
              {PROPERTIES_SEEN.map((v) => (
                <Pill key={v} label={v} active={profile.propertiesSeen === v} onClick={() => setSingle("propertiesSeen", v)} />
              ))}
            </FilterRow>

            <FilterRow number={6} label="Which location is your first choice?">
              <DistrictPicker
                selected={profile.firstChoiceDistrict}
                onSelect={(d) => setSingle("firstChoiceDistrict", d)}
              />
            </FilterRow>

            <FilterRow number={7} label="Other preferred locations">
              <MultiDistrictPicker
                selected={profile.otherPreferredDistricts ?? []}
                exclude={profile.firstChoiceDistrict}
                onChange={(districts) =>
                  setProfile((p) => ({ ...p, otherPreferredDistricts: districts }))
                }
              />
            </FilterRow>

            <FilterRow number={8} label="How many bedrooms are you looking for?">
              {BEDROOM_OPTIONS.map((v) => {
                const min = v === "Studio" ? 0 : v === "8+" ? 8 : parseInt(v, 10);
                return (
                  <Pill
                    key={v}
                    label={v}
                    active={profile.minBedrooms === min}
                    onClick={() => setProfile((p) => ({ ...p, minBedrooms: p.minBedrooms === min ? undefined : min }))}
                  />
                );
              })}
            </FilterRow>

            <FilterRow number={9} label="Choose the condition of the property">
              {ALL_CONDITIONS.map((v) => (
                <Pill key={v} label={v} active={condition.includes(v)} onClick={() => toggle("preferredCondition", v)} />
              ))}
            </FilterRow>

            <FilterRow number={10} label="What facing do you prefer?">
              {ALL_FACINGS.map((v) => (
                <Pill key={v} label={v} active={facing.includes(v)} onClick={() => toggle("preferredFacing", v)} />
              ))}
            </FilterRow>

            <FilterRow number={11} label="Number of parking lots preferred">
              {PARKING_LOT_OPTIONS.map((v) => (
                <Pill key={v} label={v} active={profile.parkingLots === v} onClick={() => setSingle("parkingLots", v)} />
              ))}
            </FilterRow>

            <FilterRow number={12} label="How much do you intend to invest?">
              <div className="w-full space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {BUDGET_RANGES.map((v) => (
                    <Pill
                      key={v}
                      label={v}
                      active={profile.budgetRange === v && !budgetConfirmed}
                      onClick={() => {
                        setSingle("budgetRange", v);
                        setBudgetMin("");
                        setBudgetMax("");
                        setBudgetConfirmed(false);
                      }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    type="number"
                    min={0}
                    value={budgetMin}
                    onChange={(e) => { setBudgetMin(e.target.value); setBudgetConfirmed(false); }}
                    placeholder="Min (S$)"
                    className="w-32 border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-200"
                  />
                  <span className="text-gray-400 text-sm">–</span>
                  <input
                    type="number"
                    min={0}
                    value={budgetMax}
                    onChange={(e) => { setBudgetMax(e.target.value); setBudgetConfirmed(false); }}
                    placeholder="Max (S$)"
                    className="w-32 border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-200"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (budgetMin || budgetMax) {
                        setBudgetConfirmed(true);
                        setProfile((p) => ({ ...p, budgetRange: undefined }));
                      }
                    }}
                    className="px-4 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-900 text-white text-sm font-medium transition"
                  >
                    Confirm
                  </button>
                  {budgetConfirmed && (
                    <span className="text-xs text-red-600 font-medium">
                      ✓ S${Number(budgetMin || 0).toLocaleString()} – {budgetMax ? `S$${Number(budgetMax).toLocaleString()}` : "No limit"}
                    </span>
                  )}
                </div>
              </div>
            </FilterRow>

            <FilterRow number={13} label="When do you intend to move in?">
              {MOVE_IN_TIMELINES.map((v) => (
                <Pill key={v} label={v} active={profile.moveInTimeline === v} onClick={() => setSingle("moveInTimeline", v)} />
              ))}
            </FilterRow>

            <FilterRow number={14} label="Do you have an agent serving you?">
              {["Yes", "No"].map((v) => (
                <Pill key={v} label={v} active={profile.hasAgent === v.toLowerCase()} onClick={() => setSingle("hasAgent", v.toLowerCase())} />
              ))}
            </FilterRow>

            <FilterRow number={15} label="Land size (sqft)">
              <div className="w-full space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {LAND_SIZE_PRESETS.map((preset) => {
                    const active =
                      !landSizeConfirmed &&
                      (preset.min ?? undefined) === (profile.landSizeMin ?? undefined) &&
                      (preset.max ?? undefined) === (profile.landSizeMax ?? undefined);
                    return (
                      <Pill
                        key={preset.label}
                        label={preset.label}
                        size="sm"
                        active={active}
                        onClick={() => {
                          setLandSizeConfirmed(false);
                          setLandMin(preset.min != null ? String(preset.min) : "");
                          setLandMax(preset.max != null ? String(preset.max) : "");
                          setProfile((p) => ({
                            ...p,
                            landSizeMin: preset.min,
                            landSizeMax: preset.max,
                          }));
                        }}
                      />
                    );
                  })}
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    type="number"
                    min={0}
                    value={landMin}
                    onChange={(e) => {
                      setLandMin(e.target.value);
                      setLandSizeConfirmed(false);
                    }}
                    placeholder="Min"
                    className="w-28 border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-200"
                  />
                  <span className="text-gray-400 text-sm">–</span>
                  <input
                    type="number"
                    min={0}
                    value={landMax}
                    onChange={(e) => {
                      setLandMax(e.target.value);
                      setLandSizeConfirmed(false);
                    }}
                    placeholder="Max"
                    className="w-28 border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-200"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (landMin || landMax) {
                        setLandSizeConfirmed(true);
                        setProfile((p) => ({
                          ...p,
                          landSizeMin: landMin ? Number(landMin) : undefined,
                          landSizeMax: landMax ? Number(landMax) : undefined,
                        }));
                      }
                    }}
                    className="px-4 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-900 text-white text-sm font-medium transition"
                  >
                    Confirm
                  </button>
                  {landSizeConfirmed && (
                    <span className="text-xs text-red-600 font-medium">
                      ✓ {Number(landMin || 0).toLocaleString()} –{" "}
                      {landMax ? Number(landMax).toLocaleString() : "No limit"} sqft
                    </span>
                  )}
                </div>
              </div>
            </FilterRow>

            <FilterRow number={16} label="Do you need to sell your current property first?">
              {["Yes", "No"].map((v) => (
                <Pill key={v} label={v} active={profile.needToSell === v.toLowerCase()} onClick={() => setSingle("needToSell", v.toLowerCase())} />
              ))}
            </FilterRow>

            <FilterRow number={17} label="Do you need a recommendation for an IPA?">
              {["Yes", "No"].map((v) => (
                <Pill key={v} label={v} active={profile.needIPA === v.toLowerCase()} onClick={() => setSingle("needIPA", v.toLowerCase())} />
              ))}
            </FilterRow>

            <FilterRow number={18} label="Select features the property MUST have">
              {MUST_HAVE_FEATURES.map((v) => (
                <Pill key={v} label={v} active={features.includes(v)} onClick={() => toggle("mustHaveFeatures", v)} />
              ))}
            </FilterRow>

          </div>

          <div className="px-8 py-6 border-t border-gray-100 flex items-center justify-between gap-4 bg-gray-50 rounded-b-2xl">
            <span className="text-xs text-gray-400">
              {Object.values(profile).filter((v) => v !== undefined && (Array.isArray(v) ? v.length > 0 : true)).length} sections answered
            </span>
            <div className="flex items-center gap-3">
              {isWelcome && (
                <button
                  type="button"
                  onClick={() => { window.location.href = "/listings"; }}
                  className="text-sm text-gray-400 hover:text-gray-600 transition"
                >
                  Skip for now
                </button>
              )}
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-7 py-2.5 rounded-full transition disabled:opacity-50 shadow-md"
              >
                {saved ? (
                  <><Check size={15} />{isWelcome ? "Saved! Redirecting…" : "Saved!"}</>
                ) : saving ? "Saving…" : (
                  isWelcome ? "Save & Browse Listings" : "Save Preferences"
                )}
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          You can update your preferences any time from the profile menu.
        </p>
      </div>
    </div>
  );
};

const BuyerProfilePage: FC = () => (
  <Suspense
    fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600" />
      </div>
    }
  >
    <BuyerProfileContent />
  </Suspense>
);

export default BuyerProfilePage;
