"use client";

import {
  useState,
  useCallback,
  useRef,
  useEffect,
  FC,
  ChangeEvent,
  FormEvent,
  MouseEvent,
} from "react";
import { useRouter } from "next/navigation";
import { Search, ChevronDown, Home, X, Check } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type DropdownName =
  | "propertyType"
  | "district"
  | "tenure"
  | "condition"
  | "bedrooms"
  | "facing"
  | "mrt"
  | "priceMin"
  | "priceMax"
  | "landSizeMin"
  | "landSizeMax"
  | "buyRent"
  | null;

interface FormDataType {
  buyRent: string;
  propertyType: string[];
  district: string[];
  priceMin: string;
  priceMax: string;
  tenure: string[];
  landSizeMin: string;
  landSizeMax: string;
  condition: string[];
  bedrooms: string[];
  mrt: string[];
  street: string;
  houseNumber: string;
  facing: string[];
  lift: boolean;
  pool: boolean;
  grannyRoom: boolean;
  parking: string;
}

interface PropertyTypesType {
  [key: string]: string[];
}

// ─── Sub-component props ───────────────────────────────────────────────────────

interface CustomDropdownProps {
  label: string;
  options: string[];
  value: string[];
  onChange: (value: string) => void;
  name: DropdownName;
  placeholder?: string;
  openDropdown: DropdownName;
  setOpenDropdown: (v: DropdownName) => void;
}

interface MRTDropdownProps {
  label: string;
  options: string[];
  value: string[];
  onChange: (value: string[]) => void;
  name: DropdownName;
  openDropdown: DropdownName;
  setOpenDropdown: (v: DropdownName) => void;
}

interface PropertyTypeDropdownProps {
  label: string;
  options: PropertyTypesType;
  value: string[];
  onChange: (value: string) => void;
  name: DropdownName;
  openDropdown: DropdownName;
  setOpenDropdown: (v: DropdownName) => void;
}

interface PriceRangeInputProps {
  priceMinRef: React.RefObject<HTMLInputElement | null>;
  priceMaxRef: React.RefObject<HTMLInputElement | null>;
  priceMinRawRef: React.MutableRefObject<string>;
  priceMaxRawRef: React.MutableRefObject<string>;
  priceMinDisplay: string;
  priceMaxDisplay: string;
  formData: FormDataType;
  setFormData: React.Dispatch<React.SetStateAction<FormDataType>>;
  openDropdown: DropdownName;
  setOpenDropdown: (v: DropdownName) => void;
  formatDisplay: (v: string) => string;
  priceOptions: readonly string[];
}

interface LandSizeInputProps {
  landSizeMinRef: React.RefObject<HTMLInputElement | null>;
  landSizeMaxRef: React.RefObject<HTMLInputElement | null>;
  landSizeMinRawRef: React.MutableRefObject<string>;
  landSizeMaxRawRef: React.MutableRefObject<string>;
  formData: FormDataType;
  setFormData: React.Dispatch<React.SetStateAction<FormDataType>>;
  openDropdown: DropdownName;
  setOpenDropdown: (v: DropdownName) => void;
  formatDisplay: (v: string) => string;
  landSizeOptions: readonly string[];
}

// ─── Shared helpers ────────────────────────────────────────────────────────────

const LABEL_STYLES = "block text-xs font-bold uppercase tracking-wider text-gray-800 mb-2 ml-1";
const BASE_BTN =
  "w-full px-4 py-3.5 bg-white border border-gray-400 hover:border-gray-600 rounded-xl text-gray-900 focus:outline-none focus:border-[#E60023] focus:ring-2 focus:ring-[#E60023] transition-all duration-200 cursor-pointer flex justify-between items-center";

const noScroll = (e: MouseEvent) => e.preventDefault();

// ─── CustomDropdown (defined OUTSIDE HeroSearch so it never remounts) ──────────

const CustomDropdown: FC<CustomDropdownProps> = ({
  label, options, value, onChange, name, placeholder,
  openDropdown, setOpenDropdown,
}) => {
  const isOpen = openDropdown === name;
  return (
    <div className="relative w-full">
      <label className={LABEL_STYLES}>{label}</label>
      <button
        type="button"
        onClick={() => setOpenDropdown(isOpen ? null : name)}
        className={BASE_BTN}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <span className="font-normal text-[15px] truncate text-gray-900">
          {value.length > 0 ? value.join(", ") : placeholder || "Any"}
        </span>
        <ChevronDown
          size={18}
          className={`transition-transform duration-300 text-gray-600 shrink-0 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>
      {isOpen && (
        <div
          className="absolute top-[calc(100%+8px)] left-0 right-0 bg-white border border-gray-300 rounded-xl shadow-lg z-50 max-h-64 overflow-y-auto overflow-x-hidden p-2"
          role="listbox"
        >
          {options.map((option) => (
            <div
              key={option}
              role="option"
              aria-selected={value.includes(option)}
              onMouseDown={noScroll}
              onClick={() => onChange(option)}
              className="flex items-center px-3 py-2.5 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer group select-none"
            >
              <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors flex-shrink-0 ${value.includes(option) ? "bg-[#E60023] border-[#E60023]" : "border-gray-400 group-hover:border-[#E60023]"}`}>
                {value.includes(option) && <Check size={12} strokeWidth={3} className="text-white" />}
              </div>
              <span className="ml-3 text-[14px] text-gray-900 font-normal">{option}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── MRTDropdown ───────────────────────────────────────────────────────────────

const MRTDropdown: FC<MRTDropdownProps> = ({
  label, options, value, onChange, name, openDropdown, setOpenDropdown,
}) => {
  const [query, setQuery] = useState("");
  const [filtered, setFiltered] = useState(options);
  const debRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const isOpen = openDropdown === name;

  const onSearch = useCallback((q: string) => {
    setQuery(q);
    if (debRef.current) clearTimeout(debRef.current);
    debRef.current = setTimeout(() =>
      setFiltered(options.filter((o) => o.toLowerCase().includes(q.toLowerCase()))),
      150,
    );
  }, [options]);

  useEffect(() => {
    if (isOpen) {
      searchRef.current?.focus({ preventScroll: true });
    } else {
      setQuery("");
      setFiltered(options);
    }
  }, [isOpen, options]);

  useEffect(() => () => { if (debRef.current) clearTimeout(debRef.current); }, []);

  return (
    <div className="relative w-full">
      <label className={LABEL_STYLES}>{label}</label>
      <button
        type="button"
        onClick={() => setOpenDropdown(isOpen ? null : name)}
        className={BASE_BTN}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <span className="font-normal text-[15px] truncate text-gray-900">
          {value.length > 0 ? value.join(", ") : "Any Station"}
        </span>
        <ChevronDown size={18} className={`transition-transform duration-300 text-gray-600 shrink-0 ${isOpen ? "rotate-180" : ""}`} />
      </button>
      {isOpen && (
        <div
          className="absolute top-[calc(100%+8px)] left-0 right-0 bg-white border border-gray-300 rounded-xl shadow-lg z-50 flex flex-col max-h-80 overflow-hidden"
          role="listbox"
        >
          <div className="p-2 border-b border-gray-200">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                ref={searchRef}
                placeholder="Search MRT..."
                value={query}
                onChange={(e) => onSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-300 focus:border-[#E60023] focus:ring-2 focus:ring-[#E60023] rounded-lg text-[14px] text-gray-900 font-normal outline-none transition-all"
              />
            </div>
          </div>
          <div className="overflow-y-auto p-2">
            {filtered.length > 0 ? (
              filtered.map((o) => (
                <div
                  key={o}
                  role="option"
                  aria-selected={value.includes(o)}
                  onMouseDown={noScroll}
                  onClick={() => onChange(value.includes(o) ? value.filter((m) => m !== o) : [...value, o])}
                  className="flex items-center px-3 py-2.5 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer group select-none"
                >
                  <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors flex-shrink-0 ${value.includes(o) ? "bg-[#E60023] border-[#E60023]" : "border-gray-400 group-hover:border-[#E60023]"}`}>
                    {value.includes(o) && <Check size={12} strokeWidth={3} className="text-white" />}
                  </div>
                  <span className="ml-3 text-[14px] text-gray-900 font-normal">{o}</span>
                </div>
              ))
            ) : (
              <div className="px-4 py-6 text-[14px] text-gray-600 text-center font-normal">No stations found</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ─── PropertyTypeDropdown ──────────────────────────────────────────────────────

const PropertyTypeDropdown: FC<PropertyTypeDropdownProps> = ({
  label, options, value, onChange, name, openDropdown, setOpenDropdown,
}) => {
  const isOpen = openDropdown === name;
  return (
    <div className="relative w-full">
      <label className={LABEL_STYLES}>{label}</label>
      <button
        type="button"
        onClick={() => setOpenDropdown(isOpen ? null : name)}
        className={BASE_BTN}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <span className="font-normal text-[15px] truncate text-gray-900">
          {value.length > 0 ? value.join(", ") : "All Types"}
        </span>
        <ChevronDown size={18} className={`transition-transform duration-300 text-gray-600 shrink-0 ${isOpen ? "rotate-180" : ""}`} />
      </button>
      {isOpen && (
        <div
          className="absolute top-[calc(100%+8px)] left-0 right-0 bg-white border border-gray-300 rounded-xl shadow-lg z-50 max-h-96 overflow-y-auto p-2"
          role="listbox"
        >
          {Object.entries(options).map(([cat, subs]) => (
            <div key={cat} className="mb-2 last:mb-0">
              <div className="sticky top-0 bg-white px-3 py-2 font-bold text-[11px] text-gray-700 uppercase tracking-widest z-10 border-b border-gray-200">
                {cat}
              </div>
              {subs.map((opt) => (
                <div
                  key={opt}
                  role="option"
                  aria-selected={value.includes(opt)}
                  onMouseDown={noScroll}
                  onClick={() => onChange(opt)}
                  className="flex items-center px-3 py-2.5 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer group select-none"
                >
                  <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors flex-shrink-0 ${value.includes(opt) ? "bg-[#E60023] border-[#E60023]" : "border-gray-400 group-hover:border-[#E60023]"}`}>
                    {value.includes(opt) && <Check size={12} strokeWidth={3} className="text-white" />}
                  </div>
                  <span className="ml-3 text-[14px] text-gray-900 font-normal">{opt}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── PriceRangeInput ───────────────────────────────────────────────────────────

const PriceRangeInput: FC<PriceRangeInputProps> = ({
  priceMinRef, priceMaxRef, priceMinRawRef, priceMaxRawRef,
  priceMinDisplay, priceMaxDisplay,
  formData, setFormData, openDropdown, setOpenDropdown,
  formatDisplay, priceOptions,
}) => {
  const fields = [
    { id: "priceMin", ref: priceMinRef, rawRef: priceMinRawRef, display: priceMinDisplay, key: "priceMin" as const, label: "Min Price", ddKey: "priceMin" as DropdownName },
    { id: "priceMax", ref: priceMaxRef, rawRef: priceMaxRawRef, display: priceMaxDisplay, key: "priceMax" as const, label: "Max Price", ddKey: "priceMax" as DropdownName },
  ];
  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-6">
      {fields.map(({ id, ref, rawRef, display, key, label, ddKey }) => {
        const isOpen = openDropdown === ddKey;
        return (
          <div key={id} className="relative group">
            <label htmlFor={id} className={LABEL_STYLES}>{label}</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 font-medium text-[15px] pointer-events-none z-10">S$</span>
              <input
                id={id}
                ref={ref}
                type="text"
                name={id}
                defaultValue={display}
                onChange={(e) => { rawRef.current = e.target.value.replace(/\D/g, ""); }}
                onBlur={(e) => {
                  const raw = rawRef.current || e.target.value.replace(/\D/g, "");
                  setFormData((p) => ({ ...p, [key]: raw }));
                  const f = raw ? formatDisplay(raw) : "";
                  if (ref.current) ref.current.value = f;
                  rawRef.current = raw;
                }}
                onFocus={() => {
                  const u = (ref.current?.value ?? "").replace(/\D/g, "");
                  if (ref.current) ref.current.value = u;
                  rawRef.current = u;
                }}
                placeholder="Any"
                inputMode="numeric"
                className="w-full pl-10 pr-10 py-3.5 bg-white border border-gray-400 hover:border-gray-600 rounded-xl text-gray-900 placeholder-gray-500 focus:outline-none focus:border-[#E60023] focus:ring-2 focus:ring-[#E60023] font-normal text-[15px] cursor-text transition-all duration-200"
                aria-haspopup="listbox"
                aria-expanded={isOpen}
              />
              <button
                type="button"
                onMouseDown={noScroll}
                onClick={(e) => { e.stopPropagation(); setOpenDropdown(isOpen ? null : ddKey); }}
                className="cursor-pointer absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800 z-20 p-1.5 rounded-lg transition-colors"
              >
                <ChevronDown size={18} />
              </button>
              {isOpen && (
                <div
                  className="absolute top-[calc(100%+8px)] left-0 right-0 bg-white border border-gray-300 rounded-xl shadow-lg mt-1 z-50 max-h-48 overflow-y-auto p-2"
                  role="listbox"
                >
                  <button
                    type="button"
                    className="px-3 py-2.5 rounded-lg text-left text-[14px] font-medium text-gray-900 hover:bg-gray-100 w-full flex items-center justify-between transition-colors mb-1"
                    onMouseDown={noScroll}
                    onClick={(e) => { e.stopPropagation(); setFormData((p) => ({ ...p, [key]: "" })); setOpenDropdown(null); }}
                  >
                    <span>No Limit</span>
                    {!formData[key] && <div className="w-2 h-2 rounded-full bg-[#E60023]" />}
                  </button>
                  {priceOptions.map((o) => (
                    <button
                      key={o}
                      type="button"
                      onMouseDown={noScroll}
                      onClick={(e) => { e.stopPropagation(); setFormData((p) => ({ ...p, [key]: o })); setOpenDropdown(null); }}
                      className="px-3 py-2.5 rounded-lg text-left text-[14px] font-normal text-gray-900 hover:bg-gray-100 w-full flex items-center justify-between transition-colors"
                      role="option"
                      aria-selected={formData[key] === o}
                    >
                      <span>S${parseInt(o).toLocaleString()}</span>
                      {formData[key] === o && <div className="w-2 h-2 rounded-full bg-[#E60023]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ─── LandSizeInput ─────────────────────────────────────────────────────────────

const LandSizeInput: FC<LandSizeInputProps> = ({
  landSizeMinRef, landSizeMaxRef, landSizeMinRawRef, landSizeMaxRawRef,
  formData, setFormData, openDropdown, setOpenDropdown,
  formatDisplay, landSizeOptions,
}) => {
  const fields = [
    { id: "landSizeMin", ref: landSizeMinRef, rawRef: landSizeMinRawRef, key: "landSizeMin" as const, label: "Min Land Size (sqft)", ddKey: "landSizeMin" as DropdownName },
    { id: "landSizeMax", ref: landSizeMaxRef, rawRef: landSizeMaxRawRef, key: "landSizeMax" as const, label: "Max Land Size (sqft)", ddKey: "landSizeMax" as DropdownName },
  ];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
      {fields.map(({ id, ref, rawRef, key, label, ddKey }) => {
        const isOpen = openDropdown === ddKey;
        return (
          <div key={id} className="relative group">
            <label htmlFor={id} className={LABEL_STYLES}>{label}</label>
            <div className="relative">
              <input
                id={id}
                ref={ref}
                type="text"
                name={id}
                onChange={(e) => { rawRef.current = e.target.value.replace(/\D/g, ""); }}
                onBlur={(e) => {
                  const raw = rawRef.current || e.target.value.replace(/\D/g, "");
                  setFormData((p) => ({ ...p, [key]: raw }));
                  const f = raw ? formatDisplay(raw) : "";
                  if (ref.current) ref.current.value = f;
                  rawRef.current = raw;
                }}
                onFocus={() => {
                  const u = (ref.current?.value ?? "").replace(/\D/g, "");
                  if (ref.current) ref.current.value = u;
                  rawRef.current = u;
                }}
                placeholder="Any"
                inputMode="numeric"
                className="w-full pl-4 pr-10 py-3.5 bg-white border border-gray-400 hover:border-gray-600 rounded-xl text-gray-900 placeholder-gray-500 focus:outline-none focus:border-[#E60023] focus:ring-2 focus:ring-[#E60023] font-normal text-[15px] cursor-text transition-all duration-200"
                aria-haspopup="listbox"
                aria-expanded={isOpen}
              />
              <button
                type="button"
                onMouseDown={noScroll}
                onClick={(e) => { e.stopPropagation(); setOpenDropdown(isOpen ? null : ddKey); }}
                className="cursor-pointer absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800 z-20 p-1.5 rounded-lg transition-colors"
              >
                <ChevronDown size={18} />
              </button>
              {isOpen && (
                <div
                  className="absolute top-[calc(100%+8px)] left-0 right-0 bg-white border border-gray-300 rounded-xl shadow-lg mt-1 z-50 max-h-48 overflow-y-auto p-2"
                  role="listbox"
                >
                  <button
                    type="button"
                    className="px-3 py-2.5 rounded-lg text-left text-[14px] font-medium text-gray-900 hover:bg-gray-100 w-full flex items-center justify-between transition-colors mb-1"
                    onMouseDown={noScroll}
                    onClick={(e) => { e.stopPropagation(); setFormData((p) => ({ ...p, [key]: "" })); setOpenDropdown(null); }}
                  >
                    <span>No Limit</span>
                    {!formData[key] && <div className="w-2 h-2 rounded-full bg-[#E60023]" />}
                  </button>
                  {landSizeOptions.map((o) => (
                    <button
                      key={o}
                      type="button"
                      onMouseDown={noScroll}
                      onClick={(e) => { e.stopPropagation(); setFormData((p) => ({ ...p, [key]: o })); setOpenDropdown(null); }}
                      className="px-3 py-2.5 rounded-lg text-left text-[14px] font-normal text-gray-900 hover:bg-gray-100 w-full flex items-center justify-between transition-colors"
                      role="option"
                      aria-selected={formData[key] === o}
                    >
                      <span>{parseInt(o).toLocaleString()} sqft</span>
                      {formData[key] === o && <div className="w-2 h-2 rounded-full bg-[#E60023]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ─── Static data (outside component so it never re-creates) ───────────────────

const PROPERTY_TYPES: PropertyTypesType = {
  Condo: ["Condominium", "Apartment", "Walk-up", "Executive Condominium"],
  Landed: ["Terraced House", "Corner Terrace", "Semi-Detached House", "Detached / Bungalow", "Good Class Bungalow", "Cluster House", "Shophouse", "Town House", "Conservation House", "Land Only"],
  HDB: ["1-Room / Studio", "2A", "2I (Improved)", "2S (Standard)", "2-Room Flexi", "3A", "3NG (New Generation)", "3A (Modified)", "3NG (Modified)", "3I (Improved)", "3I (Modified)", "3S (Simplified)", "3STD (Standard)", "3PA (3 Room Premium Apartment)", "4A", "4NG (New Generation)", "4PA (4 Room Premium Apartment)", "4I (Improved)", "4S (Simplified)", "4STD (Standard)", "5A", "5I", "5PA (5 Room Premium Apartment)", "5S", "Jumbo", "EA (Exec Apartment)", "EM (Exec Maisonette)", "MG (Multi-Generation)", "Terrace"],
};

const DISTRICTS = ["D01 Boat Quay / Raffles Place / Marina","D02 Chinatown / Tanjong Pagar","D03 Alexandra / Commonwealth","D04 Harbourfront / Telok Blangah","D05 Buona Vista / West Coast / Clementi","D06 City Hall / Clarke Quay","D07 Beach Road / Bugis / Rochor","D08 Farrer Park / Serangoon Rd","D09 Orchard / River Valley","D10 Tanglin / Holland / Bukit Timah","D11 Newton / Novena","D12 Balestier / Toa Payoh","D13 Macpherson / Potong Pasir","D14 Eunos / Geylang / Paya Lebar","D15 East Coast / Marine Parade","D16 Bedok / Upper East Coast","D17 Changi Airport / Changi Village","D18 Pasir Ris / Tampines","D19 Hougang / Punggol / Sengkang","D20 Ang Mo Kio / Bishan / Thomson","D21 Clementi Park / Upper Bukit Timah","D22 Boon Lay / Jurong / Tuas","D23 Dairy Farm / Bukit Panjang / Choa Chu Kang","D24 Lim Chu Kang / Tengah","D25 Admiralty / Woodlands","D26 Mandai / Upper Thomson","D27 Sembawang / Yishun","D28 Seletar / Yio Chu Kang"];

const MRT_STATIONS = ["CG1/DT35 Expo MRT","CG2 Changi Airport MRT","EW1/CP1/CR5 Pasir Ris MRT","EW2/DT32 Tampines MRT","EW3 Simei MRT","EW4/CG Tanah Merah MRT","EW5 Bedok MRT","EW6 Kembangan MRT","EW7 Eunos MRT","EW8/CC9 Paya Lebar MRT","EW9 Aljunied MRT","EW10 Kallang MRT","EW11 Lavender MRT","EW12/DT14 Bugis MRT","EW13/NS25 City Hall MRT","EW14/NS26 Raffles Place MRT","EW15 Tanjong Pagar MRT","EW16/NE3/TE17 Outram Park MRT","EW17 Tiong Bahru MRT","EW18 Redhill MRT","EW19 Queenstown MRT","EW20 Commonwealth MRT","EW21/CC22 Buona Vista MRT","EW22 Dover MRT","EW23 Clementi MRT","EW24/NS1/JE5 Jurong East MRT","EW25 Chinese Garden MRT","EW26 Lakeside MRT","EW27/JS8 Boon Lay MRT","EW28 Pioneer MRT","EW29 Joo Koon MRT","EW30 Gul Circle MRT","EW31 Tuas Crescent MRT","EW32 Tuas West Road MRT","EW33 Tuas Link MRT","NS2 Bukit Batok MRT","NS3 Bukit Gombak MRT","NS4/BP1/JS1 Choa Chu Kang MRT","NS5 Yew Tee MRT","NS7 Kranji MRT","NS8 Marsiling MRT","NS9/TE2 Woodlands MRT","NS10 Admiralty MRT","NS11 Sembawang MRT","NS12 Canberra MRT","NS13 Yishun MRT","NS14 Khatib MRT","NS15 Yio Chu Kang MRT","NS16/CR11 Ang Mo Kio MRT","NS17/CC15 Bishan MRT","NS18 Braddell MRT","NS19 Toa Payoh MRT","NS20 Novena MRT","NS21/DT11 Newton MRT","NS22/TE14 Orchard MRT","NS23 Somerset MRT","NS24/NE6/CC1 Dhoby Ghaut MRT","NS25/EW13 City Hall MRT","NS26/EW14 Raffles Place MRT","NS27/CE2/TE20 Marina Bay MRT","NS28 Marina South Pier MRT","NE1/CC29 HarbourFront MRT","NE3/EW16/TE17 Outram Park MRT","NE4/DT19 Chinatown MRT","NE5 Clarke Quay MRT","NE6/NS24/CC1 Dhoby Ghaut MRT","NE7/DT12 Little India MRT","NE8 Farrer Park MRT","NE9 Boon Keng MRT","NE10 Potong Pasir MRT","NE11 Woodleigh MRT","NE12/CC13 Serangoon MRT","NE13 Kovan MRT","NE14/CR8 Hougang MRT","NE15 Buangkok MRT","NE16/STC Sengkang MRT","NE17/PTC/CP4 Punggol MRT","NE18 Punggol Coast MRT","CC2 Bras Basah MRT","CC3 Esplanade MRT","CC4/DT15 Promenade MRT","CC5 Nicoll Highway MRT","CC6 Stadium MRT","CC7 Mountbatten MRT","CC8 Dakota MRT","CC9/EW8 Paya Lebar MRT","CC10/DT26 MacPherson MRT","CC11 Tai Seng MRT","CC12 Bartley MRT","CC13/NE12 Serangoon MRT","CC14 Lorong Chuan MRT","CC16 Marymount MRT","CC17/TE9 Caldecott MRT","CC19/DT9 Botanic Gardens MRT","CC20 Farrer Road MRT","CC21 Holland Village MRT","CC22/EW21 Buona Vista MRT","CC23 One-North MRT","CC24 Kent Ridge MRT","CC25 Haw Par Villa MRT","CC26 Pasir Panjang MRT","CC27 Labrador Park MRT","CC28 Telok Blangah MRT","CC29/NE1 HarbourFront MRT","CC30 Keppel MRT","CC31 Cantonment MRT","CC32 Prince Edward Road MRT","CE1/DT16 Bayfront MRT","CE2/NS27/TE20 Marina Bay MRT","DT1/BP6 Bukit Panjang MRT","DT2 Cashew MRT","DT3 Hillview MRT","DT4 Hume MRT","DT5 Beauty World MRT","DT6 King Albert Park MRT","DT7 Sixth Avenue MRT","DT8 Tan Kah Kee MRT","DT9/CC19 Botanic Gardens MRT","DT10/TE11 Stevens MRT","DT11/NS21 Newton MRT","DT12/NE7 Little India MRT","DT13 Rochor MRT","DT14/EW12 Bugis MRT","DT15/CC4 Promenade MRT","DT16/CE1 Bayfront MRT","DT17 Downtown MRT","DT18 Telok Ayer MRT","DT19/NE4 Chinatown MRT","DT20 Fort Canning MRT","DT21 Bencoolen MRT","DT22 Jalan Besar MRT","DT23 Bendemeer MRT","DT24 Geylang Bahru MRT","DT25 Mattar MRT","DT26/CC10 MacPherson MRT","DT27 Ubi MRT","DT28 Kaki Bukit MRT","DT29 Bedok North MRT","DT30 Bedok Reservoir MRT","DT31 Tampines West MRT","DT32/EW2 Tampines MRT","DT33 Tampines East MRT","DT34 Upper Changi MRT","DT35/CG1 Expo MRT","DT36 Xilin MRT","DT37/TE31 Sungei Bedok MRT","TE1 Woodlands North MRT","TE2/NS9 Woodlands MRT","TE3 Woodlands South MRT","TE4 Springleaf MRT","TE5 Lentor MRT","TE6 Mayflower MRT","TE7/CR13 Bright Hill MRT","TE8 Upper Thomson MRT","TE9/CC17 Caldecott MRT","TE10 Mount Pleasant MRT","TE11/DT10 Stevens MRT","TE12 Napier MRT","TE13 Orchard Boulevard MRT","TE14/NS22 Orchard MRT","TE15 Great World MRT","TE16 Havelock MRT","TE17/EW16/NE3 Outram Park MRT","TE18 Maxwell MRT","TE19 Shenton Way MRT","TE20/NS27/CE2 Marina Bay MRT","TE21 Marina South MRT","TE22 Gardens by the Bay MRT","TE22A Founders' Memorial MRT","TE23 Tanjong Rhu MRT","TE24 Katong Park MRT","TE25 Tanjong Katong MRT","TE26 Marine Parade MRT","TE27 Marine Terrace MRT","TE28 Siglap MRT","TE29 Bayshore MRT","TE30 Bedok South MRT","TE31/DT37 Sungei Bedok MRT","JE1 Tengah Plantation MRT","JE2 Tengah Park MRT","JE3 Bukit Batok West MRT","JE4 Toh Guan MRT","JE5/NS1/EW24 Jurong East MRT","JE6 Jurong Town Hall MRT","JE7 Pandan Reservoir MRT","JS1/NS4/BP1 Choa Chu Kang MRT","JS2 Choa Chu Kang West","JS3 Tengah MRT","JS4 Hong Kah MRT","JS5 Corporation MRT","JS6 Jurong West MRT","JS7 Bahar Junction MRT","JS8/EW27 Boon Lay MRT","JS9 Enterprise MRT","JS10 Tukang MRT","JS11 Jurong Hill MRT","JS12 Jurong Pier MRT","JW1 Gek Poh MRT","JW2 Tawas MRT","JW3 Nanyang Gateway MRT","JW4 Nanyang Crescent MRT","JW5 Peng Kang Hill MRT"];

const PRICE_OPTIONS = ["200000","300000","400000","500000","600000","700000","800000","900000","1000000","1250000","1500000","2000000","2500000","3000000","4000000","5000000","6000000","8000000","10000000","15000000","20000000","30000000","50000000"] as const;

const LAND_SIZE_OPTIONS = ["500","750","1000","1200","1500","2000","2500","3000","4000","5000","7500","10000","15000","20000","30000","40000","50000"] as const;

const TENURES = ["Freehold / 999 Years", "99-103 Years"];
const CONDITIONS = ["Brand New", "Renovated", "Original"];
const BEDROOM_OPTIONS = ["Studio", "1", "2", "3", "4", "5", "6", "7", "8"];
const FACING_OPTIONS = ["North", "North East", "North West", "South", "South East", "South West", "East", "West"];

const AMENITIES = [
  { name: "lift" as const, label: "Private Lift" },
  { name: "pool" as const, label: "Swimming Pool" },
  { name: "grannyRoom" as const, label: "Granny Room" }, // matches DB + URL value
];

const INITIAL_FORM: FormDataType = {
  buyRent: "Buy", propertyType: [], district: [], priceMin: "", priceMax: "",
  tenure: [], landSizeMin: "", landSizeMax: "", condition: [], bedrooms: [],
  mrt: [], street: "", houseNumber: "", facing: [],
  lift: false, pool: false, grannyRoom: false, parking: "",
};

const formatDisplay = (value: string): string => {
  const num = parseInt(value, 10);
  return isNaN(num) ? "" : new Intl.NumberFormat("en-US").format(num);
};

// ─── HeroSearch (main component) ──────────────────────────────────────────────

const HeroSearch: FC = () => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<DropdownName>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const priceMinRef = useRef<HTMLInputElement>(null);
  const priceMaxRef = useRef<HTMLInputElement>(null);
  const landSizeMinRef = useRef<HTMLInputElement>(null);
  const landSizeMaxRef = useRef<HTMLInputElement>(null);
  const priceMinRawRef = useRef("");
  const priceMaxRawRef = useRef("");
  const landSizeMinRawRef = useRef("");
  const landSizeMaxRawRef = useRef("");

  const [formData, setFormData] = useState<FormDataType>(INITIAL_FORM);
  const [priceMinDisplay, setPriceMinDisplay] = useState("");
  const [priceMaxDisplay, setPriceMaxDisplay] = useState("");

  // Keep price display in sync when cleared or set from dropdown
  useEffect(() => {
    const f = formData.priceMin ? formatDisplay(formData.priceMin) : "";
    setPriceMinDisplay(f);
    if (priceMinRef.current) { priceMinRef.current.value = f; priceMinRawRef.current = formData.priceMin; }
  }, [formData.priceMin]);

  useEffect(() => {
    const f = formData.priceMax ? formatDisplay(formData.priceMax) : "";
    setPriceMaxDisplay(f);
    if (priceMaxRef.current) { priceMaxRef.current.value = f; priceMaxRawRef.current = formData.priceMax; }
  }, [formData.priceMax]);

  useEffect(() => {
    if (formData.landSizeMin === "" && landSizeMinRef.current) { landSizeMinRef.current.value = ""; landSizeMinRawRef.current = ""; }
  }, [formData.landSizeMin]);

  useEffect(() => {
    if (formData.landSizeMax === "" && landSizeMaxRef.current) { landSizeMaxRef.current.value = ""; landSizeMaxRawRef.current = ""; }
  }, [formData.landSizeMax]);

  // Close dropdown on outside click
  useEffect(() => {
    if (!openDropdown) return;
    const onPointerDown = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (!t) return;
      if (t.closest('[aria-haspopup="listbox"], [role="listbox"], [role="option"]')) return;
      setOpenDropdown(null);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpenDropdown(null); };
    document.addEventListener("pointerdown", onPointerDown as EventListener, true);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown as EventListener, true);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [openDropdown]);

  // ── Handlers ──

  const toggleMulti = useCallback((field: keyof FormDataType, val: string) => {
    setFormData((prev) => {
      const arr = prev[field] as string[];
      return { ...prev, [field]: arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val] };
    });
  }, []);

  const handleCheckbox = useCallback((name: keyof FormDataType) => {
    setFormData((prev) => ({ ...prev, [name]: !prev[name] }));
  }, []);

  const handleClearFilters = useCallback(() => {
    setFormData(INITIAL_FORM);
    setPriceMinDisplay(""); setPriceMaxDisplay("");
    [priceMinRef, priceMaxRef, landSizeMinRef, landSizeMaxRef].forEach((r) => { if (r.current) r.current.value = ""; });
    priceMinRawRef.current = ""; priceMaxRawRef.current = "";
    landSizeMinRawRef.current = ""; landSizeMaxRawRef.current = "";
    setOpenDropdown(null);
  }, []);

  const handleSearch = useCallback((e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const currentPriceMin = priceMinRef.current?.value.replace(/\$|,/g, "") ?? formData.priceMin;
    const currentPriceMax = priceMaxRef.current?.value.replace(/\$|,/g, "") ?? formData.priceMax;
    const currentLandMin = landSizeMinRef.current?.value.replace(/\D/g, "") ?? formData.landSizeMin;
    const currentLandMax = landSizeMaxRef.current?.value.replace(/\D/g, "") ?? formData.landSizeMax;

    const params = new URLSearchParams();
    if (formData.buyRent === "Buy") params.append("listingType", "For Sale");
    else if (formData.buyRent === "Rent") params.append("listingType", "For Rent");

    formData.propertyType.forEach((pt) => params.append("houseType", pt));
    formData.district.forEach((d) => params.append("district", d));
    if (currentPriceMin) params.append("priceMin", currentPriceMin);
    if (currentPriceMax) params.append("priceMax", currentPriceMax);
    formData.mrt.forEach((m) => params.append("mrt", m));

    const expandedTenures: string[] = [];
    formData.tenure.forEach((t) => {
      if (t === "Freehold / 999 Years") expandedTenures.push("Freehold", "9999-year Leasehold", "999-year Leasehold");
      else if (t === "99-103 Years") expandedTenures.push("99-year Leasehold", "103-year Leasehold", "110-year Leasehold");
      else expandedTenures.push(t);
    });
    expandedTenures.forEach((t) => params.append("tenure", t));
    formData.condition.forEach((c) => params.append("condition", c));
    formData.bedrooms.forEach((b) => params.append("bedrooms", b));
    if (currentLandMin) params.append("landSizeMin", currentLandMin);
    if (currentLandMax) params.append("landSizeMax", currentLandMax);
    if (formData.street) params.append("street", formData.street);
    if (formData.houseNumber) params.append("houseNumber", formData.houseNumber);
    formData.facing.forEach((f) => params.append("facing", f));
    if (formData.parking) params.append("parking", formData.parking);
    if (formData.lift) params.append("amenities", "Lift");
    if (formData.pool) params.append("amenities", "Pool");
    if (formData.grannyRoom) params.append("amenities", "Granny Room"); // must match DB value exactly

    const qs = params.toString();
    router.push(`/listings${qs ? `?${qs}` : ""}`);
  }, [formData, router]);

  // ── Render ──

  return (
    <section
      className="relative bg-cover bg-center min-h-screen flex items-center justify-center font-sans text-gray-900"
      style={{ backgroundImage: "url('https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=1600&height=900&auto=format&fit=crop&q=80')" }}
      aria-label="Property search hero section"
    >
      <div className="absolute inset-0 bg-black/60" />

      <div className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 z-10 flex flex-col items-center">

        <div className="text-center mb-10 sm:mb-12 w-full">
          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight mb-3 drop-shadow-lg sm:whitespace-nowrap">
            Discover Your Perfect Home In Singapore
          </h1>
          <p className="text-sm sm:text-base text-gray-100 max-w-2xl mx-auto px-2 font-medium drop-shadow">
            Explore exclusive real estate listings in prime districts with premium amenities.
          </p>
        </div>

        <form
          ref={formRef}
          onSubmit={handleSearch}
          className="w-full bg-white rounded-2xl shadow-xl p-6 sm:p-8 lg:p-10 transition-all duration-300 border border-gray-300"
          aria-label="Property search filters"
        >
          {/* Buy / Rent */}
          <div className="mb-8 flex justify-center sm:justify-start">
            <div className="flex bg-gray-100 p-1 rounded-xl border border-gray-300">
              {["Buy", "Rent"].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, buyRent: opt }))}
                  className={`px-8 py-2.5 rounded-lg font-bold text-[15px] transition-all duration-300 ease-out focus:outline-none ${formData.buyRent === opt ? "bg-white text-[#E60023] shadow ring-2 ring-[#E60023]" : "text-gray-700 hover:text-gray-900 hover:bg-gray-200/50"}`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Main Filters */}
          <fieldset className="mb-8">
            <legend className="sr-only">Main Property Filters</legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              <PropertyTypeDropdown
                label="Property Type" options={PROPERTY_TYPES} name="propertyType"
                value={formData.propertyType} onChange={(v) => toggleMulti("propertyType", v)}
                openDropdown={openDropdown} setOpenDropdown={setOpenDropdown}
              />
              <CustomDropdown
                label="District" options={DISTRICTS} name="district" placeholder="All Districts"
                value={formData.district} onChange={(v) => toggleMulti("district", v)}
                openDropdown={openDropdown} setOpenDropdown={setOpenDropdown}
              />
              <CustomDropdown
                label="Tenure" options={TENURES} name="tenure" placeholder="Any Tenure"
                value={formData.tenure} onChange={(v) => toggleMulti("tenure", v)}
                openDropdown={openDropdown} setOpenDropdown={setOpenDropdown}
              />
            </div>
          </fieldset>

          {/* Price Range */}
          <fieldset className="mb-6">
            <legend className="sr-only">Price Range</legend>
            <PriceRangeInput
              priceMinRef={priceMinRef} priceMaxRef={priceMaxRef}
              priceMinRawRef={priceMinRawRef} priceMaxRawRef={priceMaxRawRef}
              priceMinDisplay={priceMinDisplay} priceMaxDisplay={priceMaxDisplay}
              formData={formData} setFormData={setFormData}
              openDropdown={openDropdown} setOpenDropdown={setOpenDropdown}
              formatDisplay={formatDisplay} priceOptions={PRICE_OPTIONS}
            />
          </fieldset>

          {/* Advanced Filters */}
          <div className={`overflow-hidden transition-all duration-500 ease-in-out ${open ? "max-h-[2000px] opacity-100 mt-8 mb-8" : "max-h-0 opacity-0 m-0"}`}>
            <fieldset id="advanced-filters" className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-300 shadow-sm">
              <div className="flex items-center gap-3 mb-8">
                <div className="p-2 bg-gray-100 rounded-lg border border-gray-300 text-[#E60023]">
                  <Home size={18} strokeWidth={2.5} />
                </div>
                <h3 className="text-lg font-bold text-gray-900">Additional Specifications</h3>
              </div>

              {/* Land Size */}
              <fieldset className="mb-8">
                <legend className="sr-only">Land Size</legend>
                <LandSizeInput
                  landSizeMinRef={landSizeMinRef} landSizeMaxRef={landSizeMaxRef}
                  landSizeMinRawRef={landSizeMinRawRef} landSizeMaxRawRef={landSizeMaxRawRef}
                  formData={formData} setFormData={setFormData}
                  openDropdown={openDropdown} setOpenDropdown={setOpenDropdown}
                  formatDisplay={formatDisplay} landSizeOptions={LAND_SIZE_OPTIONS}
                />
              </fieldset>

              {/* Condition & Bedrooms */}
              <fieldset className="mb-8">
                <legend className="sr-only">Condition and Bedrooms</legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
                  <CustomDropdown
                    label="Condition" options={CONDITIONS} name="condition" placeholder="Any"
                    value={formData.condition} onChange={(v) => toggleMulti("condition", v)}
                    openDropdown={openDropdown} setOpenDropdown={setOpenDropdown}
                  />
                  <CustomDropdown
                    label="Bedrooms" options={BEDROOM_OPTIONS} name="bedrooms" placeholder="Any"
                    value={formData.bedrooms} onChange={(v) => toggleMulti("bedrooms", v)}
                    openDropdown={openDropdown} setOpenDropdown={setOpenDropdown}
                  />
                </div>
              </fieldset>

              {/* MRT & Facing */}
              <fieldset className="mb-8">
                <legend className="sr-only">MRT and Facing</legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
                  <MRTDropdown
                    label="Nearby MRT" options={MRT_STATIONS} name="mrt"
                    value={formData.mrt} onChange={(v) => setFormData((p) => ({ ...p, mrt: v }))}
                    openDropdown={openDropdown} setOpenDropdown={setOpenDropdown}
                  />
                  <CustomDropdown
                    label="Property Facing" options={FACING_OPTIONS} name="facing" placeholder="Any"
                    value={formData.facing} onChange={(v) => toggleMulti("facing", v)}
                    openDropdown={openDropdown} setOpenDropdown={setOpenDropdown}
                  />
                </div>
              </fieldset>

              {/* Address */}
              <fieldset className="mb-8">
                <legend className="sr-only">Address Details</legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
                  <div>
                    <label htmlFor="houseNumber" className={LABEL_STYLES}>House Number</label>
                    <input
                      id="houseNumber" type="text" name="houseNumber" value={formData.houseNumber}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => setFormData((p) => ({ ...p, houseNumber: e.target.value }))}
                      placeholder="e.g. 12A"
                      className="w-full px-4 py-3.5 bg-white border border-gray-400 hover:border-gray-600 rounded-xl text-gray-900 placeholder-gray-500 focus:outline-none focus:border-[#E60023] focus:ring-2 focus:ring-[#E60023] font-normal transition-all duration-200 text-[15px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="street" className={LABEL_STYLES}>Area or Street Name</label>
                    <input
                      id="street" type="text" name="street" value={formData.street}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => setFormData((p) => ({ ...p, street: e.target.value }))}
                      placeholder="e.g. Orchard Road"
                      className="w-full px-4 py-3.5 bg-white border border-gray-400 hover:border-gray-600 rounded-xl text-gray-900 placeholder-gray-500 focus:outline-none focus:border-[#E60023] focus:ring-2 focus:ring-[#E60023] font-normal transition-all duration-200 text-[15px]"
                    />
                  </div>
                </div>
              </fieldset>

              {/* Amenities */}
              <fieldset>
                <legend className={LABEL_STYLES}>Amenities</legend>
                <div className="flex flex-wrap gap-4 mt-2">
                  {AMENITIES.map((f) => (
                    <div
                      key={f.name}
                      onMouseDown={noScroll}
                      onClick={() => handleCheckbox(f.name)}
                      className={`flex items-center gap-3 px-4 py-3 border rounded-xl cursor-pointer transition-all duration-200 select-none ${formData[f.name] ? "border-[#E60023] bg-[#E60023]/10 text-[#E60023] font-bold" : "border-gray-400 bg-white text-gray-900 font-medium hover:border-gray-600 hover:bg-gray-100"}`}
                    >
                      <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors flex-shrink-0 ${formData[f.name] ? "bg-[#E60023] border-[#E60023]" : "border-gray-400"}`}>
                        {formData[f.name] && <Check size={12} strokeWidth={3} className="text-white" />}
                      </div>
                      <span className="text-[15px]">{f.label}</span>
                    </div>
                  ))}
                </div>
              </fieldset>
            </fieldset>
          </div>

          {/* Action Row */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 pt-4 relative w-full">
            <button
              type="submit"
              className="w-full sm:w-auto bg-[#E60023] hover:bg-[#CC001F] text-white py-3.5 px-12 rounded-xl font-bold text-[16px] tracking-wide transition-all duration-300 shadow-md hover:shadow-lg flex items-center justify-center gap-3 focus:outline-none focus:ring-4 focus:ring-[#E60023]/30 order-1"
              aria-label="Search properties"
            >
              <Search size={18} strokeWidth={2.5} className="text-white" />
              <span>Search Properties</span>
            </button>

            <div className="flex items-center justify-center w-full sm:w-auto gap-6 order-2 sm:absolute sm:right-0">
              <button
                type="button"
                onClick={() => setOpen(!open)}
                className="flex items-center gap-2 text-[15px] font-bold text-gray-700 hover:text-gray-900 transition-colors py-2 px-1 focus:outline-none rounded-lg focus:ring-2 focus:ring-gray-300"
                aria-expanded={open}
                aria-controls="advanced-filters"
              >
                <div className={`p-1 rounded-full bg-gray-100 border border-gray-300 transition-transform duration-300 ${open ? "rotate-180" : ""}`}>
                  <ChevronDown size={16} className="text-gray-800" strokeWidth={2.5} />
                </div>
                <span>{open ? "Hide filters" : "Advanced filters"}</span>
              </button>

              <button
                type="button"
                onClick={handleClearFilters}
                className="flex items-center gap-1.5 text-[15px] font-bold text-gray-500 hover:text-[#E60023] transition-colors py-2 px-1 focus:outline-none rounded-lg focus:ring-2 focus:ring-[#E60023]/20"
              >
                <X size={16} strokeWidth={2.5} />
                <span>Clear all</span>
              </button>
            </div>
          </div>
        </form>

        {/* Trust Indicators */}
        <div className="mt-14 w-full max-w-4xl mx-auto grid grid-cols-3 divide-x divide-white/20 bg-black/60 backdrop-blur-md border border-white/20 rounded-2xl py-6 sm:py-8 shadow-2xl">
          <div className="flex flex-col items-center px-2 sm:px-4">
            <p className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">2,500+</p>
            <p className="text-[11px] sm:text-sm font-bold uppercase tracking-widest text-gray-300 mt-2 sm:mt-3">Properties</p>
          </div>
          <div className="flex flex-col items-center px-2 sm:px-4">
            <p className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">15k+</p>
            <p className="text-[11px] sm:text-sm font-bold uppercase tracking-widest text-gray-300 mt-2 sm:mt-3">Buyers</p>
          </div>
          <div className="flex flex-col items-center px-2 sm:px-4">
            <p className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">24/7</p>
            <p className="text-[11px] sm:text-sm font-bold uppercase tracking-widest text-gray-300 mt-2 sm:mt-3">Support</p>
          </div>
        </div>

      </div>
    </section>
  );
};

export default HeroSearch;