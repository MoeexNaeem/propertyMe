"use client";

import { useState, useEffect, useCallback, useRef, FC, ChangeEvent, FormEvent, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Search, ChevronDown, CheckCircle2, AlertCircle, Loader, X } from "lucide-react";

interface SearchCriteriaForm {
  buyRent: string;
  propertyType: string[];
  district: string[];
  tenure: string[];
  priceMin: string;
  priceMax: string;
  bedroomsMin: string;
  bedroomsMax: string;
  landSizeMin: string;
  landSizeMax: string;
  builtUpMin: string;
  builtUpMax: string;
  facing: string[];
  condition: string[];
  mrt: string[];
  amenities: string[];
  remarks: string;
}

interface SubmitStatus { type: "success" | "error"; message: string; }

type DropdownName = "propertyType" | "district" | "tenure" | "condition" | "facing" | "mrt" | "amenities" | null;

// ─── Multi-select Dropdown ─────────────────────────────────────────────────
interface MultiDropdownProps {
  label: string;
  options: string[];
  value: string[];
  onChange: (selected: string[]) => void;
  name: DropdownName;
  openDropdown: DropdownName;
  setOpenDropdown: (d: DropdownName) => void;
  hasSearch?: boolean;
}

const MultiDropdown: FC<MultiDropdownProps> = ({ label, options, value, onChange, name, openDropdown, setOpenDropdown, hasSearch = false }) => {
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const filtered = hasSearch ? options.filter(o => o.toLowerCase().includes(q.toLowerCase())) : options;
  const isOpen = openDropdown === name;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpenDropdown(null);
    };
    if (isOpen) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [isOpen, setOpenDropdown]);

  const toggle = (opt: string) => {
    onChange(value.includes(opt) ? value.filter(v => v !== opt) : [...value, opt]);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpenDropdown(isOpen ? null : name)}
        className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl text-left text-gray-900 hover:border-gray-400 focus:border-red-500 focus:ring-2 focus:ring-red-500 transition flex justify-between items-center"
        aria-haspopup="listbox" aria-expanded={isOpen}
      >
        <span className="font-medium truncate text-sm">
          {value.length > 0 ? value.join(", ") : label}
        </span>
        <ChevronDown size={18} className={`transition text-gray-600 flex-shrink-0 ${isOpen ? "rotate-180" : ""}`} />
      </button>
      {isOpen && (
        <div className="absolute top-full left-0 right-0 bg-white border border-gray-300 rounded-xl shadow-lg mt-1 z-50 max-h-72 overflow-hidden flex flex-col" role="listbox">
          {hasSearch && (
            <div className="p-2 border-b border-gray-200">
              <input type="text" placeholder="Search..." value={q} onChange={e => setQ(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500" autoFocus />
            </div>
          )}
          <div className="overflow-y-auto flex-1">
            {filtered.map(opt => (
              <label key={opt} className="flex items-center gap-2 px-4 py-2.5 hover:bg-red-50 cursor-pointer text-sm">
                <input type="checkbox" checked={value.includes(opt)} onChange={() => toggle(opt)}
                  className="w-4 h-4 accent-red-600 cursor-pointer" />
                <span className="text-gray-900">{opt}</span>
              </label>
            ))}
            {filtered.length === 0 && <div className="px-4 py-3 text-sm text-gray-500 text-center">No results</div>}
          </div>
        </div>
      )}
    </div>
  );
};

// ─── PropertyType grouped dropdown ──────────────────────────────────────────
interface GroupedPropertyTypeDropdownProps {
  value: string[];
  onChange: (selected: string[]) => void;
  openDropdown: DropdownName;
  setOpenDropdown: (d: DropdownName) => void;
}

const PropertyTypeGroupedDropdown: FC<GroupedPropertyTypeDropdownProps> = ({ value, onChange, openDropdown, setOpenDropdown }) => {
  const ref = useRef<HTMLDivElement>(null);
  const isOpen = openDropdown === "propertyType";
  const groups: Record<string, string[]> = {
    Condo: ["Condominium","Apartment","Walk-up","Executive Condominium"],
    Landed: ["Terraced House","Corner Terrace","Semi-Detached House","Detached / Bungalow","Good Class Bungalow","Cluster House","Shophouse","Town House","Conservation House","Land Only"],
    HDB: ["1-Room / Studio","2A","2I (Improved)","2S (Standard)","2-Room Flexi","3A","3NG (New Generation)","3A (Modified)","3NG (Modified)","3I (Improved)","3I (Modified)","3S (Simplified)","3STD (Standard)","3PA (3 Room Premium Apartment)","4A","4NG (New Generation)","4PA (4 Room Premium Apartment)","4I (Improved)","4S (Simplified)","4STD (Standard)","5A","5I","5PA (5 Room Premium Apartment)","5S","Jumbo","EA (Exec Apartment)","EM (Exec Maisonette)","MG (Multi-Generation)","Terrace"],
  };

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpenDropdown(null);
    };
    if (isOpen) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [isOpen, setOpenDropdown]);

  const toggle = (opt: string) => {
    onChange(value.includes(opt) ? value.filter(v => v !== opt) : [...value, opt]);
  };

  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpenDropdown(isOpen ? null : "propertyType")}
        className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl text-left text-gray-900 hover:border-gray-400 focus:border-red-500 focus:ring-2 focus:ring-red-500 transition flex justify-between items-center"
        aria-haspopup="listbox" aria-expanded={isOpen}>
        <span className="font-medium truncate text-sm">{value.length > 0 ? value.join(", ") : "Any Property Type"}</span>
        <ChevronDown size={18} className={`transition text-gray-600 flex-shrink-0 ${isOpen ? "rotate-180" : ""}`} />
      </button>
      {isOpen && (
        <div className="absolute top-full left-0 right-0 bg-white border border-gray-300 rounded-xl shadow-lg mt-1 z-50 max-h-96 overflow-y-auto" role="listbox">
          {Object.entries(groups).map(([cat, subs]) => (
            <div key={cat}>
              <div className="sticky top-0 bg-gray-100 px-4 py-2 font-bold text-sm text-gray-900 border-b">{cat}</div>
              {subs.map(opt => (
                <label key={opt} className="flex items-center gap-2 px-4 py-2.5 hover:bg-red-50 cursor-pointer text-sm">
                  <input type="checkbox" checked={value.includes(opt)} onChange={() => toggle(opt)} className="w-4 h-4 accent-red-600 cursor-pointer" />
                  <span className="text-gray-900">{opt}</span>
                </label>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── Main Page ──────────────────────────────────────────────────────────────
export default function BuyerSearchCriteriaPage(): ReactNode {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<SubmitStatus | null>(null);
  const [openDropdown, setOpenDropdown] = useState<DropdownName>(null);

  const [form, setForm] = useState<SearchCriteriaForm>({
    buyRent: "Buy",
    propertyType: [],
    district: [],
    tenure: [],
    priceMin: "",
    priceMax: "",
    bedroomsMin: "",
    bedroomsMax: "",
    landSizeMin: "",
    landSizeMax: "",
    builtUpMin: "",
    builtUpMax: "",
    facing: [],
    condition: [],
    mrt: [],
    amenities: [],
    remarks: "",
  });

  // Auth check
  useEffect(() => {
    const check = async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (!res.ok) { router.push("/login"); return; }
        const user = await res.json() as { role: string };
        if (user.role !== "buyer") { router.push("/"); return; }
        setIsAuthenticated(true);
      } catch { router.push("/login"); }
    };
    check();
  }, [router]);

  const districts = ["D01 Boat Quay / Raffles Place / Marina","D02 Chinatown / Tanjong Pagar","D03 Alexandra / Commonwealth","D04 Harbourfront / Telok Blangah","D05 Buona Vista / West Coast / Clementi New Town","D06 City Hall / Clarke Quay","D07 Beach Road / Bugis / Rochor","D08 Farrer Park / Serangoon Rd","D09 Orchard / River Valley","D10 Tanglin / Holland / Bukit Timah","D11 Newton / Novena","D12 Balestier / Toa Payoh","D13 Macpherson / Potong Pasir","D14 Eunos / Geylang / Paya Lebar","D15 East Coast / Marine Parade","D16 Bedok / Upper East Coast","D17 Changi Airport / Changi Village","D18 Pasir Ris / Tampines","D19 Hougang / Punggol / Sengkang","D20 Ang Mo Kio / Bishan / Thomson","D21 Clementi Park / Upper Bukit Timah","D22 Boon Lay / Jurong / Tuas","D23 Dairy Farm / Bukit Panjang / Choa Chu Kang","D24 Lim Chu Kang / Tengah","D25 Admiralty / Woodlands","D26 Mandai / Upper Thomson","D27 Sembawang / Yishun","D28 Seletar / Yio Chu Kang"];
  const tenures   = ["Freehold / 999 Years","99-103 Years"];
  const facings   = ["North","North East","North West","South","South East","South West","East","West"];
  const conditions = ["Brand New","Renovated","Original"];
  const amenitiesList = ["Lift","Pool","Granny Room"];
  const bedroomOpts = ["Studio","1","2","3","4","5","6","7","8+"];
  const mrtStations = ["CG1/DT35 Expo MRT","CG2 Changi Airport MRT","EW1/CP1/CR5 Pasir Ris MRT","EW2/DT32 Tampines MRT","EW3 Simei MRT","EW4/CG Tanah Merah MRT","EW5 Bedok MRT","EW6 Kembangan MRT","EW7 Eunos MRT","EW8/CC9 Paya Lebar MRT","EW9 Aljunied MRT","EW10 Kallang MRT","EW11 Lavender MRT","EW12/DT14 Bugis MRT","EW13/NS25 City Hall MRT","EW14/NS26 Raffles Place MRT","EW15 Tanjong Pagar MRT","EW16/NE3/TE17 Outram Park MRT","EW17 Tiong Bahru MRT","EW18 Redhill MRT","EW19 Queenstown MRT","EW20 Commonwealth MRT","NS2 Bukit Batok MRT","NS3 Bukit Gombak MRT","NS4/BP1/JS1 Choa Chu Kang MRT","NS5 Yew Tee MRT","NS7 Kranji MRT","NS8 Marsiling MRT","NS9/TE2 Woodlands MRT","NS10 Admiralty MRT","NS11 Sembawang MRT","NS12 Canberra MRT","NS13 Yishun MRT","NS14 Khatib MRT","NS15 Yio Chu Kang MRT","NS16/CR11 Ang Mo Kio MRT","NS17/CC15 Bishan MRT","NS18 Braddell MRT","NS19 Toa Payoh MRT","NS20 Novena MRT","NS21/DT11 Newton MRT","NS22/TE14 Orchard MRT","NS23 Somerset MRT","NS24/NE6/CC1 Dhoby Ghaut MRT","NS27/CE2/TE20 Marina Bay MRT","NE1/CC29 HarbourFront MRT","NE4/DT19 Chinatown MRT","NE5 Clarke Quay MRT","NE7/DT12 Little India MRT","NE8 Farrer Park MRT","NE9 Boon Keng MRT","NE10 Potong Pasir MRT","NE11 Woodleigh MRT","NE12/CC13 Serangoon MRT","NE13 Kovan MRT","NE14/CR8 Hougang MRT","NE15 Buangkok MRT","NE16/STC Sengkang MRT","NE17/PTC/CP4 Punggol MRT","NE18 Punggol Coast MRT","CC2 Bras Basah MRT","CC3 Esplanade MRT","CC4/DT15 Promenade MRT","CC5 Nicoll Highway MRT","CC6 Stadium MRT","CC7 Mountbatten MRT","CC8 Dakota MRT","CC9/EW8 Paya Lebar MRT","CC10/DT26 MacPherson MRT","CC11 Tai Seng MRT","CC12 Bartley MRT","CC13/NE12 Serangoon MRT","CC14 Lorong Chuan MRT","CC16 Marymount MRT","CC17/TE9 Caldecott MRT","CC19/DT9 Botanic Gardens MRT","CC20 Farrer Road MRT","CC21 Holland Village MRT","CC22/EW21 Buona Vista MRT","CC23 One-North MRT","CC24 Kent Ridge MRT","CC25 Haw Par Villa MRT","CC26 Pasir Panjang MRT","CC27 Labrador Park MRT","CC28 Telok Blangah MRT","DT1/BP6 Bukit Panjang MRT","DT2 Cashew MRT","DT3 Hillview MRT","DT5 Beauty World MRT","DT6 King Albert Park MRT","DT7 Sixth Avenue MRT","DT8 Tan Kah Kee MRT","DT9/CC19 Botanic Gardens MRT","DT10/TE11 Stevens MRT","DT11/NS21 Newton MRT","DT12/NE7 Little India MRT","DT13 Rochor MRT","DT14/EW12 Bugis MRT","DT17 Downtown MRT","DT18 Telok Ayer MRT","DT19/NE4 Chinatown MRT","DT20 Fort Canning MRT","DT21 Bencoolen MRT","DT22 Jalan Besar MRT","DT23 Bendemeer MRT","DT24 Geylang Bahru MRT","DT25 Mattar MRT","DT26/CC10 MacPherson MRT","DT27 Ubi MRT","DT28 Kaki Bukit MRT","DT29 Bedok North MRT","DT30 Bedok Reservoir MRT","DT31 Tampines West MRT","DT32/EW2 Tampines MRT","DT33 Tampines East MRT","DT34 Upper Changi MRT","TE1 Woodlands North MRT","TE2/NS9 Woodlands MRT","TE3 Woodlands South MRT","TE4 Springleaf MRT","TE5 Lentor MRT","TE6 Mayflower MRT","TE7/CR13 Bright Hill MRT","TE8 Upper Thomson MRT","TE9/CC17 Caldecott MRT","TE10 Mount Pleasant MRT","TE11/DT10 Stevens MRT","TE12 Napier MRT","TE13 Orchard Boulevard MRT","TE14/NS22 Orchard MRT","TE15 Great World MRT","TE16 Havelock MRT","TE17/EW16/NE3 Outram Park MRT","TE18 Maxwell MRT","TE19 Shenton Way MRT","TE20/NS27/CE2 Marina Bay MRT","TE21 Marina South MRT","TE22 Gardens by the Bay MRT","TE23 Tanjong Rhu MRT","TE24 Katong Park MRT","TE25 Tanjong Katong MRT","TE26 Marine Parade MRT","TE27 Marine Terrace MRT","TE28 Siglap MRT","TE29 Bayshore MRT","TE30 Bedok South MRT","TE31/DT37 Sungei Bedok MRT"];

  const setMulti = (field: keyof SearchCriteriaForm) => (val: string[]) => {
    setForm(prev => ({ ...prev, [field]: val }));
  };

  const handleInput = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const fmtNum = (v: string) => v.replace(/[^\d]/g, "").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const handleNumeric = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: fmtNum(value) }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setSubmitStatus(null);
    try {
      // Save to localStorage as JSON (buyer's local criteria) and show success
      // In a real implementation this would POST to /api/buyer/search-criteria
      const criteriaData = {
        ...form,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem("buyerSearchCriteria", JSON.stringify(criteriaData));
      setSubmitStatus({ type: "success", message: "Your search criteria has been saved successfully!" });
    } catch {
      setSubmitStatus({ type: "error", message: "Failed to save criteria. Please try again." });
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewMatches = () => {
    const params = new URLSearchParams();
    if (form.buyRent === "Buy") params.append("listingType", "For Sale");
    else if (form.buyRent === "Rent") params.append("listingType", "For Rent");
    form.propertyType.forEach(p => params.append("houseType", p));
    form.district.forEach(d => params.append("district", d));
    // Expand lumped tenure options into actual DB values
    const expandedTenures: string[] = [];
    form.tenure.forEach((t: string) => {
      if (t === "Freehold / 999 Years") {
        expandedTenures.push("Freehold", "9999-year Leasehold", "999-year Leasehold");
      } else if (t === "99-103 Years") {
        expandedTenures.push("99-year Leasehold", "103-year Leasehold", "110-year Leasehold");
      } else {
        expandedTenures.push(t);
      }
    });
    expandedTenures.forEach((t: string) => params.append("tenure", t));
    if (form.priceMin) params.append("priceMin", form.priceMin.replace(/,/g, ""));
    if (form.priceMax) params.append("priceMax", form.priceMax.replace(/,/g, ""));
    if (form.bedroomsMin) params.append("bedroomsMin", form.bedroomsMin);
    form.facing.forEach(f => params.append("facing", f));
    form.condition.forEach(c => params.append("condition", c));
    form.mrt.forEach(m => params.append("mrt", m));
    form.amenities.forEach(a => params.append("amenities", a));
    router.push(`/listings?${params.toString()}`);
  };

  if (isAuthenticated === null) {
    return <div className="min-h-screen bg-white flex items-center justify-center"><Loader size={32} className="animate-spin text-red-600" /></div>;
  }
  if (!isAuthenticated) return null;

  const sectionClass = "bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8 border-l-4 border-l-red-600";
  const inputClass = "w-full px-4 py-3 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 transition font-medium text-sm";
  const labelClass = "block text-sm font-semibold text-gray-700 mb-2";

  return (
    <div className="min-h-screen bg-gray-50 py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-black mb-2">My Search Criteria</h1>
          <p className="text-gray-600 font-medium">Tell us what you&apos;re looking for and we&apos;ll match you with the right properties.</p>
        </div>

        {/* Status */}
        {submitStatus && (
          <div className={`mb-6 p-4 rounded-xl flex items-start gap-3 ${submitStatus.type === "success" ? "bg-green-50 border border-green-200" : "bg-red-50 border border-red-200"}`} role="alert">
            {submitStatus.type === "success" ? <CheckCircle2 size={20} className="text-green-600 shrink-0 mt-0.5" /> : <AlertCircle size={20} className="text-red-600 shrink-0 mt-0.5" />}
            <p className={`font-medium ${submitStatus.type === "success" ? "text-green-800" : "text-red-800"}`}>{submitStatus.message}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Buy / Rent */}
          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-black mb-4 flex items-center gap-2">
              <Search size={20} className="text-red-600" />
              I&apos;m Looking to
            </h2>
            <div className="flex gap-3">
              {["Buy", "Rent"].map(opt => (
                <label key={opt} className={`flex items-center gap-2 px-6 py-3 rounded-xl border-2 cursor-pointer font-semibold transition ${form.buyRent === opt ? "border-red-600 bg-red-50 text-red-700" : "border-gray-300 text-gray-700 hover:border-gray-400"}`}>
                  <input type="radio" name="buyRent" value={opt} checked={form.buyRent === opt} onChange={handleInput} className="w-4 h-4 accent-red-600" />
                  {opt}
                </label>
              ))}
            </div>
          </section>

          {/* Property Type & Location */}
          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-black mb-6">Property Preferences</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Property Type</label>
                <PropertyTypeGroupedDropdown value={form.propertyType} onChange={setMulti("propertyType")} openDropdown={openDropdown} setOpenDropdown={setOpenDropdown} />
              </div>
              <div>
                <label className={labelClass}>District</label>
                <MultiDropdown label="Any District" options={districts} value={form.district} onChange={setMulti("district")} name="district" openDropdown={openDropdown} setOpenDropdown={setOpenDropdown} />
              </div>
              <div>
                <label className={labelClass}>Tenure</label>
                <MultiDropdown label="Any Tenure" options={tenures} value={form.tenure} onChange={setMulti("tenure")} name="tenure" openDropdown={openDropdown} setOpenDropdown={setOpenDropdown} />
              </div>
              <div>
                <label className={labelClass}>Condition</label>
                <MultiDropdown label="Any Condition" options={conditions} value={form.condition} onChange={setMulti("condition")} name="condition" openDropdown={openDropdown} setOpenDropdown={setOpenDropdown} />
              </div>
              <div>
                <label className={labelClass}>Facing</label>
                <MultiDropdown label="Any Facing" options={facings} value={form.facing} onChange={setMulti("facing")} name="facing" openDropdown={openDropdown} setOpenDropdown={setOpenDropdown} />
              </div>
              <div>
                <label className={labelClass}>Nearest MRT</label>
                <MultiDropdown label="Any MRT" options={mrtStations} value={form.mrt} onChange={setMulti("mrt")} name="mrt" openDropdown={openDropdown} setOpenDropdown={setOpenDropdown} hasSearch />
              </div>
            </div>
          </section>

          {/* Budget */}
          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-black mb-6">Budget</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="priceMin" className={labelClass}>Min Price (SGD)</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-medium pointer-events-none">S$</span>
                  <input id="priceMin" type="text" name="priceMin" value={form.priceMin} onChange={handleNumeric} placeholder="e.g. 500,000" className={`${inputClass} pl-9`} inputMode="numeric" />
                </div>
              </div>
              <div>
                <label htmlFor="priceMax" className={labelClass}>Max Price (SGD)</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-medium pointer-events-none">S$</span>
                  <input id="priceMax" type="text" name="priceMax" value={form.priceMax} onChange={handleNumeric} placeholder="e.g. 2,000,000" className={`${inputClass} pl-9`} inputMode="numeric" />
                </div>
              </div>
            </div>
          </section>

          {/* Size & Rooms */}
          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-black mb-6">Size &amp; Rooms</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="bedroomsMin" className={labelClass}>Min Bedrooms</label>
                <select id="bedroomsMin" name="bedroomsMin" value={form.bedroomsMin} onChange={handleInput} className={inputClass}>
                  <option value="">Any</option>
                  {bedroomOpts.map(b => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="bedroomsMax" className={labelClass}>Max Bedrooms</label>
                <select id="bedroomsMax" name="bedroomsMax" value={form.bedroomsMax} onChange={handleInput} className={inputClass}>
                  <option value="">Any</option>
                  {bedroomOpts.map(b => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="landSizeMin" className={labelClass}>Min Land Size (sqft)</label>
                <input id="landSizeMin" type="text" name="landSizeMin" value={form.landSizeMin} onChange={handleNumeric} placeholder="e.g. 1,000" className={inputClass} inputMode="numeric" />
              </div>
              <div>
                <label htmlFor="landSizeMax" className={labelClass}>Max Land Size (sqft)</label>
                <input id="landSizeMax" type="text" name="landSizeMax" value={form.landSizeMax} onChange={handleNumeric} placeholder="e.g. 5,000" className={inputClass} inputMode="numeric" />
              </div>
              <div>
                <label htmlFor="builtUpMin" className={labelClass}>Min Built Up (sqft)</label>
                <input id="builtUpMin" type="text" name="builtUpMin" value={form.builtUpMin} onChange={handleNumeric} placeholder="e.g. 800" className={inputClass} inputMode="numeric" />
              </div>
              <div>
                <label htmlFor="builtUpMax" className={labelClass}>Max Built Up (sqft)</label>
                <input id="builtUpMax" type="text" name="builtUpMax" value={form.builtUpMax} onChange={handleNumeric} placeholder="e.g. 3,000" className={inputClass} inputMode="numeric" />
              </div>
            </div>
          </section>

          {/* Amenities */}
          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-black mb-6">Amenities</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {amenitiesList.map(a => (
                <label key={a} className={`flex items-center gap-2 p-3 rounded-xl border-2 cursor-pointer transition ${form.amenities.includes(a) ? "border-red-600 bg-red-50 text-red-700" : "border-gray-200 hover:border-gray-300"}`}>
                  <input type="checkbox" checked={form.amenities.includes(a)} onChange={() => setMulti("amenities")(form.amenities.includes(a) ? form.amenities.filter(x => x !== a) : [...form.amenities, a])} className="w-4 h-4 accent-red-600 cursor-pointer" />
                  <span className="font-medium text-sm text-gray-900">{a}</span>
                </label>
              ))}
            </div>
          </section>

          {/* Additional Remarks */}
          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-black mb-6">Additional Remarks</h2>
            <label htmlFor="remarks" className={labelClass}>Any other requirements or notes</label>
            <textarea id="remarks" name="remarks" value={form.remarks} onChange={handleInput} placeholder="e.g. Must be near good primary schools, prefer corner unit, need space for home office..." rows={4} className={`${inputClass} resize-none`} maxLength={1000} />
            <p className="text-xs text-gray-500 mt-1">{form.remarks.length}/1000</p>
          </section>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4">
            <button type="submit" disabled={isLoading}
              className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-4 rounded-xl font-bold text-lg transition shadow-sm flex items-center justify-center gap-2"
              style={{ backgroundColor: isLoading ? undefined : "#E60023" }}>
              {isLoading ? <><Loader size={20} className="animate-spin" /><span>Saving...</span></> : <span>Save My Search Criteria</span>}
            </button>
            <button type="button" onClick={handleViewMatches}
              className="sm:flex-1 bg-gray-900 hover:bg-gray-800 text-white py-4 rounded-xl font-bold text-lg transition shadow-sm flex items-center justify-center gap-2">
              <Search size={20} />
              View Matching Listings
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}