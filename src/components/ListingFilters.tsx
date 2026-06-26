"use client";

import { useState, useCallback, useRef, useEffect, FC, ReactNode, ChangeEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronDown,
  MapPin,
  Train,
  DollarSign,
  Home,
  BedDouble,
  Car,
  Waves,
  Compass,
  X,
  Zap,
  Building2,
  Ruler,
  LucideIcon,
} from "lucide-react";

// Type definitions
type DropdownName = 
  | "propertyType" 
  | "district" 
  | "tenure" 
  | "condition" 
  | "bedrooms" 
  | "bathrooms" 
  | "mrt" 
  | "facing" 
  | "priceMin" 
  | "priceMax" 
  | "landSizeMin" 
  | "landSizeMax" 
  | null;

interface FiltersType {
  propertyType: string[];
  district: string[];
  priceMin: string;
  priceMax: string;
  tenure: string[];
  landSizeMin: string;
  landSizeMax: string;
  condition: string[];
  bedrooms: string[];
  bathrooms: string[];
  mrt: string[];
  street: string;
  houseNumber: string;
  facing: string[];
  parking: string;
  openToCobroke: boolean;
  amenities: string[];
  listingType: string;
}

interface PropertyTypesType {
  [key: string]: string[];
}

interface MRTSearchableSelectProps {
  label: string;
  icon: ReactNode;
  options: readonly string[];
  open: boolean;
  onToggle: () => void;
  value: string[];
  onSelect: (value: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

interface PropertyTypeDropdownProps {
  label: string;
  icon: ReactNode;
  options: PropertyTypesType;
  open: boolean;
  onToggle: () => void;
  value: string[];
  onSelect: (value: string) => void;
}

interface CustomSelectProps {
  label: string;
  icon: ReactNode;
  options: readonly string[];
  open: boolean;
  onToggle: () => void;
  value: string | string[];
  onSelect?: (value: string) => void;
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void;
}

interface FilterGroupProps {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
}

interface CheckboxProps {
  label: string;
  icon?: ReactNode;
  groupId?: string;
  checked: boolean;
  onChange: () => void;
}

// Reusable scrollbar classes tailored to #E4000A
const scrollbarStyles = "[&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-gray-50 [&::-webkit-scrollbar-thumb]:bg-[#E4000A]/30 hover:[&::-webkit-scrollbar-thumb]:bg-[#E4000A]/60 [&::-webkit-scrollbar-thumb]:rounded-full";

interface ListingFiltersProps {
  isAgent?: boolean;
}

const ListingFilters: FC<ListingFiltersProps> = ({ isAgent = false }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [openDropdown, setOpenDropdown] = useState<DropdownName>(null);
  const dropdownRef = useRef<HTMLElement>(null);

  // Property types data with hierarchies
  const propertyTypes: PropertyTypesType = {
    Condo: [
      "Condominium",
      "Apartment",
      "Walk-up",
      "Cluster House",
      "Executive Condominium",
    ],
    Landed: [
      "Terraced House",
      "Corner Terrace",
      "Semi-Detached House",
      "Detached / Bungalow",
      "Good Class Bungalow",
      "Shophouse",
      "Town House",
      "Conservation House",
      "Land Only",
    ],
    HDB: [
      "1-Room / Studio",
      "2A",
      "2I (Improved)",
      "2S (Standard)",
      "2-Room Flexi",
      "3A",
      "3NG (New Generation)",
      "3A (Modified)",
      "3NG (Modified)",
      "3I (Improved)",
      "3I (Modified)",
      "3S (Simplified)",
      "3STD (Standard)",
      "3PA (3 Room Premium Apartment)",
      "4A",
      "4NG (New Generation)",
      "4PA (4 Room Premium Apartment)",
      "4I (Improved)",
      "4S (Simplified)",
      "4STD (Standard)",
      "5A",
      "5I",
      "5PA (5 Room Premium Apartment)",
      "5S",
      "Jumbo",
      "EA (Exec Apartment)",
      "EM (Exec Maisonette)",
      "MG (Multi-Generation)",
      "Terrace",
    ],
  };

  // Districts data - comprehensive list
  const districts: readonly string[] = [
    "D01 Boat Quay / Raffles Place / Marina",
    "D02 Chinatown / Tanjong Pagar",
    "D03 Alexandra / Commonwealth",
    "D04 Harbourfront / Telok Blangah",
    "D05 Buona Vista / West Coast / Clementi",
    "D06 City Hall / Clarke Quay",
    "D07 Beach Road / Bugis / Rochor",
    "D08 Farrer Park / Serangoon Rd",
    "D09 Orchard / River Valley",
    "D10 Tanglin / Holland / Bukit Timah",
    "D11 Newton / Novena",
    "D12 Balestier / Toa Payoh",
    "D13 Macpherson / Potong Pasir",
    "D14 Eunos / Geylang / Paya Lebar",
    "D15 East Coast / Marine Parade",
    "D16 Bedok / Upper East Coast",
    "D17 Changi Airport / Changi Village",
    "D18 Pasir Ris / Tampines",
    "D19 Hougang / Punggol / Sengkang",
    "D20 Ang Mo Kio / Bishan / Thomson",
    "D21 Clementi Park / Upper Bukit Timah",
    "D22 Boon Lay / Jurong / Tuas",
    "D23 Dairy Farm / Bukit Panjang / Choa Chu Kang",
    "D24 Lim Chu Kang / Tengah",
    "D25 Admiralty / Woodlands",
    "D26 Mandai / Upper Thomson",
    "D27 Sembawang / Yishun",
    "D28 Seletar / Yio Chu Kang",
  ];

  // Comprehensive MRT stations list
  const mrtStations: readonly string[] = [
    "CG1/DT35 Expo MRT",
    "CG2 Changi Airport MRT",
    "EW1/CP1/CR5 Pasir Ris MRT",
    "EW2/DT32 Tampines MRT",
    "EW3 Simei MRT",
    "EW4/CG Tanah Merah MRT",
    "EW5 Bedok MRT",
    "EW6 Kembangan MRT",
    "EW7 Eunos MRT",
    "EW8/CC9 Paya Lebar MRT",
    "EW9 Aljunied MRT",
    "EW10 Kallang MRT",
    "EW11 Lavender MRT",
    "EW12/DT14 Bugis MRT",
    "EW13/NS25 City Hall MRT",
    "EW14/NS26 Raffles Place MRT",
    "EW15 Tanjong Pagar MRT",
    "EW16/NE3/TE17 Outram Park MRT",
    "EW17 Tiong Bahru MRT",
    "EW18 Redhill MRT",
    "EW19 Queenstown MRT",
    "EW20 Commonwealth MRT",
    "EW21/CC22 Buona Vista MRT",
    "EW22 Dover MRT",
    "EW23 Clementi MRT",
    "EW24/NS1/JE5 Jurong East MRT",
    "EW25 Chinese Garden MRT",
    "EW26 Lakeside MRT",
    "EW27/JS8 Boon Lay MRT",
    "EW28 Pioneer MRT",
    "EW29 Joo Koon MRT",
    "EW30 Gul Circle MRT",
    "EW31 Tuas Crescent MRT",
    "EW32 Tuas West Road MRT",
    "EW33 Tuas Link MRT",
    "NS1/EW24/JE5 Jurong East MRT",
    "NS2 Bukit Batok MRT",
    "NS3 Bukit Gombak MRT",
    "NS4/BP1/JS1 Choa Chu Kang MRT",
    "NS5 Yew Tee MRT",
    "NS7 Kranji MRT",
    "NS8 Marsiling MRT",
    "NS9/TE2 Woodlands MRT",
    "NS10 Admiralty MRT",
    "NS11 Sembawang MRT",
    "NS12 Canberra MRT",
    "NS13 Yishun MRT",
    "NS14 Khatib MRT",
    "NS15 Yio Chu Kang MRT",
    "NS16/CR11 Ang Mo Kio MRT",
    "NS17/CC15 Bishan MRT",
    "NS18 Braddell MRT",
    "NS19 Toa Payoh MRT",
    "NS20 Novena MRT",
    "NS21/DT11 Newton MRT",
    "NS22/TE14 Orchard MRT",
    "NS23 Somerset MRT",
    "NS24/NE6/CC1 Dhoby Ghaut MRT",
    "NS25/EW13 City Hall MRT",
    "NS26/EW14 Raffles Place MRT",
    "NS27/CE2/TE20 Marina Bay MRT",
    "NS28 Marina South Pier MRT",
    "NE1/CC29 HarbourFront MRT",
    "NE3/EW16/TE17 Outram Park MRT",
    "NE4/DT19 Chinatown MRT",
    "NE5 Clarke Quay MRT",
    "NE6/NS24/CC1 Dhoby Ghaut MRT",
    "NE7/DT12 Little India MRT",
    "NE8 Farrer Park MRT",
    "NE9 Boon Keng MRT",
    "NE10 Potong Pasir MRT",
    "NE11 Woodleigh MRT",
    "NE12/CC13 Serangoon MRT",
    "NE13 Kovan MRT",
    "NE14/CR8 Hougang MRT",
    "NE15 Buangkok MRT",
    "NE16/STC Sengkang MRT",
    "NE17/PTC/CP4 Punggol MRT",
    "NE18 Punggol Coast MRT",
    "CC1/NS24/NE6 Dhoby Ghaut MRT",
    "CC2 Bras Basah MRT",
    "CC3 Esplanade MRT",
    "CC4/DT15 Promenade MRT",
    "CC5 Nicoll Highway MRT",
    "CC6 Stadium MRT",
    "CC7 Mountbatten MRT",
    "CC8 Dakota MRT",
    "CC9/EW8 Paya Lebar MRT",
    "CC10/DT26 MacPherson MRT",
    "CC11 Tai Seng MRT",
    "CC12 Bartley MRT",
    "CC13/NE12 Serangoon MRT",
    "CC14 Lorong Chuan MRT",
    "CC16 Marymount MRT",
    "CC17/TE9 Caldecott MRT",
    "CC19/DT9 Botanic Gardens MRT",
    "CC20 Farrer Road MRT",
    "CC21 Holland Village MRT",
    "CC22/EW21 Buona Vista MRT",
    "CC23 One-North MRT",
    "CC24 Kent Ridge MRT",
    "CC25 Haw Par Villa MRT",
    "CC26 Pasir Panjang MRT",
    "CC27 Labrador Park MRT",
    "CC28 Telok Blangah MRT",
    "CC29/NE1 HarbourFront MRT",
    "CC30 Keppel MRT",
  ];

  // Price options in numerical format for easy handling
  const priceOptions: readonly string[] = [
    "200000", "300000", "400000", "500000", "600000", "700000",
    "800000", "900000", "1000000", "1250000", "1500000", "2000000",
    "2500000", "3000000", "4000000", "5000000", "6000000", "8000000",
    "10000000", "15000000", "20000000", "30000000", "50000000",
  ];

  // Land size options
  const landSizeOptions: readonly string[] = [
    "500", "750", "1000", "1200", "1500", "2000", "2500",
    "3000", "4000", "5000", "7500", "10000", "15000", "20000",
    "30000", "40000", "50000",
  ];

  const tenures: readonly string[] = [
    "Freehold / 999 Years",
    "99-103 Years",
  ];

  const conditions: readonly string[] = ["Brand New", "Renovated", "Original"];
  const bedroomOptions: readonly string[] = ["Studio", "1", "2", "3", "4", "5", "6", "7", "8"];
  const bathroomOptions: readonly string[] = ["1", "2", "3", "4", "5", "6", "7", "8"];
  const facingOptions: readonly string[] = [
    "North", "North East", "North West", "South",
    "South East", "South West", "East", "West",
  ];

  // Initialize filters from URL params
  const [filters, setFilters] = useState<FiltersType>({
    propertyType: searchParams.getAll("houseType") || [],
    district: searchParams.getAll("district") || [],
    priceMin: searchParams.get("priceMin") || "",
    priceMax: searchParams.get("priceMax") || "",
    tenure: searchParams.getAll("tenure") || [],
    landSizeMin: searchParams.get("landSizeMin") || "",
    landSizeMax: searchParams.get("landSizeMax") || "",
    condition: searchParams.getAll("condition") || [],
    bedrooms: searchParams.getAll("bedrooms") || [],
    bathrooms: searchParams.getAll("bathrooms") || [],
    mrt: searchParams.getAll("mrt") || [],
    street: searchParams.get("street") || "",
    houseNumber: searchParams.get("houseNumber") || "",
    facing: searchParams.getAll("facing") || [],
    parking: searchParams.get("parking") || "",
    openToCobroke: searchParams.get("openToCobroke") === "true" || false,
    amenities: searchParams.getAll("amenities") || [],
    listingType: searchParams.get("listingType") || "",
  });

  const [activeFilters, setActiveFilters] = useState<number>(0);
  const [mrtSearchQuery, setMrtSearchQuery] = useState<string>("");

  // Display states for inputs
  const [priceMinDisplay, setPriceMinDisplay] = useState<string>("");
  const [priceMaxDisplay, setPriceMaxDisplay] = useState<string>("");
  const [landSizeMinDisplay, setLandSizeMinDisplay] = useState<string>("");
  const [landSizeMaxDisplay, setLandSizeMaxDisplay] = useState<string>("");

  // Format function for displaying numbers with commas
  const formatDisplay = (value: string): string => {
    if (!value) return "";
    const num = parseInt(value, 10);
    if (isNaN(num)) return "";
    return new Intl.NumberFormat("en-US").format(num);
  };

  // Calculate active filters count
  useEffect((): void => {
    const count = Object.values(filters).reduce((acc: number, val: unknown): number => {
      if (Array.isArray(val)) return acc + val.length;
      return acc + (val ? 1 : 0);
    }, 0);
    setActiveFilters(count);
  }, [filters]);

  // Sync display values when filter values change
  useEffect((): void => {
    setPriceMinDisplay(filters.priceMin ? formatDisplay(filters.priceMin) : "");
  }, [filters.priceMin]);

  useEffect((): void => {
    setPriceMaxDisplay(filters.priceMax ? formatDisplay(filters.priceMax) : "");
  }, [filters.priceMax]);

  useEffect((): void => {
    setLandSizeMinDisplay(
      filters.landSizeMin ? formatDisplay(filters.landSizeMin) : ""
    );
  }, [filters.landSizeMin]);

  useEffect((): void => {
    setLandSizeMaxDisplay(
      filters.landSizeMax ? formatDisplay(filters.landSizeMax) : ""
    );
  }, [filters.landSizeMax]);

  // Close dropdown on outside pointer (click/tap) or Escape key
  useEffect((): (() => void) => {
    if (!openDropdown) return (): void => {};

    const handlePointerDownOutside = (e: PointerEvent): void => {
      let target = e.target as Node | null;
      if (target && target.nodeType !== 1) target = target.parentElement;
      if (!target) return;
      const isDropdownArea = (target as Element).closest(
        '[aria-haspopup="listbox"], [role="listbox"]',
      );
      if (!isDropdownArea) setOpenDropdown(null);
    };

    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === "Escape") setOpenDropdown(null);
    };

    document.addEventListener("pointerdown", handlePointerDownOutside as EventListener, true);
    document.addEventListener("keydown", handleKeyDown, true);

    return (): void => {
      document.removeEventListener(
        "pointerdown",
        handlePointerDownOutside as EventListener,
        true,
      );
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [openDropdown]);

  const handleInputChange = useCallback((key: keyof FiltersType, value: string): void => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
  }, []);

  const handleSelectChange = useCallback((key: keyof FiltersType, value: string): void => {
    setFilters((prev) => {
      if (!Array.isArray(prev[key])) return prev;
      const currentArray = prev[key] as string[];
      return {
        ...prev,
        [key]: currentArray.includes(value)
          ? currentArray.filter((v) => v !== value)
          : [...currentArray, value],
      };
    });
  }, []);

  const handleCheckboxToggle = useCallback((key: keyof FiltersType, value: string): void => {
    setFilters((prev) => {
      if (!Array.isArray(prev[key])) return prev;
      const currentArray = prev[key] as string[];
      return {
        ...prev,
        [key]: currentArray.includes(value)
          ? currentArray.filter((item) => item !== value)
          : [...currentArray, value],
      };
    });
  }, []);

  const handleClear = useCallback((): void => {
    setFilters({
      propertyType: [],
      district: [],
      priceMin: "",
      priceMax: "",
      tenure: [],
      landSizeMin: "",
      landSizeMax: "",
      condition: [],
      bedrooms: [],
      bathrooms: [],
      mrt: [],
      street: "",
      houseNumber: "",
      facing: [],
      parking: "",
      openToCobroke: false,
      amenities: [],
      listingType: "",
    });
    router.push("/listings");
  }, [router]);

  const handleApply = useCallback((): void => {
    const params = new URLSearchParams();

    filters.propertyType.forEach((pt) => params.append("houseType", pt));
    filters.district.forEach((d) => params.append("district", d));

    if (filters.priceMin) params.append("priceMin", filters.priceMin);
    if (filters.priceMax) params.append("priceMax", filters.priceMax);

    // Expand lumped tenure options into actual DB values
    const expandedTenuresApply: string[] = [];
    filters.tenure.forEach((t) => {
      if (t === "Freehold / 999 Years") {
        expandedTenuresApply.push("Freehold", "9999-year Leasehold", "999-year Leasehold");
      } else if (t === "99-103 Years") {
        expandedTenuresApply.push("99-year Leasehold", "103-year Leasehold", "110-year Leasehold");
      } else {
        expandedTenuresApply.push(t);
      }
    });
    expandedTenuresApply.forEach((t) => params.append("tenure", t));

    if (filters.landSizeMin) params.append("landSizeMin", filters.landSizeMin);
    if (filters.landSizeMax) params.append("landSizeMax", filters.landSizeMax);

    filters.condition.forEach((c) => params.append("condition", c));
    filters.bedrooms.forEach((b) => params.append("bedrooms", b));
    filters.bathrooms.forEach((b) => params.append("bathrooms", b));
    filters.mrt.forEach((m) => params.append("mrt", m));
    if (filters.street) params.append("street", filters.street);
    if (filters.houseNumber) params.append("houseNumber", filters.houseNumber);
    filters.facing.forEach((f) => params.append("facing", f));
    if (filters.parking) params.append("parking", filters.parking);
    if (filters.openToCobroke) params.append("openToCobroke", "true");

    filters.amenities.forEach((amenity) => params.append("amenities", amenity));
    if (filters.listingType) params.append("listingType", filters.listingType);

    const queryString = params.toString();
    router.push(`/listings${queryString ? `?${queryString}` : ""}`);
  }, [filters, router]);

  // Auto-apply filters as they change (debounced)
  const applyDebounceRef = useRef<NodeJS.Timeout | null>(null);
  useEffect((): (() => void) => {
    if (applyDebounceRef.current) clearTimeout(applyDebounceRef.current);
    applyDebounceRef.current = setTimeout((): void => {
      const params = new URLSearchParams();

      filters.propertyType.forEach((pt) => params.append("houseType", pt));
      filters.district.forEach((d) => params.append("district", d));

      if (filters.priceMin) params.append("priceMin", filters.priceMin);
      if (filters.priceMax) params.append("priceMax", filters.priceMax);

      // Expand lumped tenure options into actual DB values
      const expandedTenuresAuto: string[] = [];
      filters.tenure.forEach((t) => {
        if (t === "Freehold / 999 Years") {
          expandedTenuresAuto.push("Freehold", "9999-year Leasehold", "999-year Leasehold");
        } else if (t === "99-103 Years") {
          expandedTenuresAuto.push("99-year Leasehold", "103-year Leasehold", "110-year Leasehold");
        } else {
          expandedTenuresAuto.push(t);
        }
      });
      expandedTenuresAuto.forEach((t) => params.append("tenure", t));

      if (filters.landSizeMin) params.append("landSizeMin", filters.landSizeMin);
      if (filters.landSizeMax) params.append("landSizeMax", filters.landSizeMax);

      filters.condition.forEach((c) => params.append("condition", c));
      filters.bedrooms.forEach((b) => params.append("bedrooms", b));
      filters.bathrooms.forEach((b) => params.append("bathrooms", b));
      filters.mrt.forEach((mrt) => params.append("mrt", mrt));
      if (filters.street) params.append("street", filters.street);
      if (filters.houseNumber) params.append("houseNumber", filters.houseNumber);
      filters.facing.forEach((f) => params.append("facing", f));
      if (filters.parking) params.append("parking", filters.parking);
      if (filters.openToCobroke) params.append("openToCobroke", "true");

      filters.amenities.forEach((amenity) => params.append("amenities", amenity));
      if (filters.listingType) params.append("listingType", filters.listingType);

      const queryString = params.toString();
      router.push(`/listings${queryString ? `?${queryString}` : ""}`);
    }, 350);

    return (): void => {
      if (applyDebounceRef.current) clearTimeout(applyDebounceRef.current);
    };
  }, [filters, router]);

  return (
    <aside
      ref={dropdownRef}
      className={`bg-white rounded-xl border border-gray-200 shadow-sm p-4 md:p-6 space-y-4 sticky top-24 h-fit max-h-[calc(100vh-6rem)] overflow-y-auto ${scrollbarStyles}`}
      aria-label="Property filters"
    >
      {/* HEADER */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-gray-900 tracking-tight">
          Filters
        </h2>
        {activeFilters > 0 && (
          <span
            className="inline-flex items-center justify-center px-2 py-1 min-w-[24px] h-6 text-xs font-bold text-white bg-[#E4000A] rounded-md shadow-sm"
            aria-label={`${activeFilters} active filters`}
          >
            {activeFilters}
          </span>
        )}
      </div>

      <div className="h-px bg-gray-200" />

      {/* TEXT INPUTS SECTION */}
      <fieldset className="space-y-3">
        <legend className="text-sm font-bold text-gray-900 mb-2">
          Location Details
        </legend>
        <input
          type="text"
          placeholder="House number"
          value={filters.houseNumber}
          onChange={(e) => handleInputChange("houseNumber", e.target.value)}
          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#E4000A] focus:ring-1 focus:ring-[#E4000A] transition-colors duration-200"
          aria-label="House number"
        />
        <input
          type="text"
          placeholder="Area or street name"
          value={filters.street}
          onChange={(e) => handleInputChange("street", e.target.value)}
          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#E4000A] focus:ring-1 focus:ring-[#E4000A] transition-colors duration-200"
          aria-label="Search by area or street name - supports partial matching and keywords"
          title="Search by area or street name. Try 'Lauw', 'Clover', 'Clover Way', 'Way', or any partial keyword."
        />
      </fieldset>

      <div className="h-px bg-gray-200" />

      {/* LISTING TYPE */}
      <fieldset>
        <legend className="text-sm font-bold text-gray-900 mb-3">Listing Type</legend>
        <div className="flex gap-2">
          {["", "For Sale", "For Rent"].map((lt) => (
            <button
              key={lt}
              type="button"
              onClick={() => setFilters(prev => ({ ...prev, listingType: lt }))}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold border transition-all ${
                filters.listingType === lt
                  ? "bg-[#E4000A] text-white border-[#E4000A]"
                  : "bg-white text-gray-700 border-gray-300 hover:border-[#E4000A]/50"
              }`}
            >
              {lt === "" ? "All" : lt}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="h-px bg-gray-200" />

      {/* PROPERTY TYPE */}
      <PropertyTypeDropdown
        label="Property Type"
        icon={<Building2 size={16} className="text-[#E4000A]" />}
        open={openDropdown === "propertyType"}
        onToggle={() =>
          setOpenDropdown(
            openDropdown === "propertyType" ? null : "propertyType",
          )
        }
        options={propertyTypes}
        value={filters.propertyType}
        onSelect={(value) => handleSelectChange("propertyType", value)}
      />

      {/* DISTRICT */}
      <CustomSelect
        label="District"
        icon={<MapPin size={16} className="text-[#E4000A]" />}
        open={openDropdown === "district"}
        onToggle={() =>
          setOpenDropdown(openDropdown === "district" ? null : "district")
        }
        options={districts}
        value={filters.district}
        onSelect={(value) => handleSelectChange("district", value)}
      />

      {/* PRICE RANGE */}
      <fieldset className="space-y-3">
        <legend className="text-sm font-bold text-gray-900 flex items-center gap-2 mb-2">
          <DollarSign size={16} className="text-[#E4000A]" />
          Price Range
        </legend>
        <div className="grid grid-cols-1 xs:grid-cols-2 gap-3">
          <div className="relative">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1 block">Minimum</label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-gray-500 font-bold text-sm pointer-events-none z-10">
                S$
              </span>
              <input
                type="text"
                placeholder="Min"
                value={priceMinDisplay}
                onChange={(e) => {
                  setPriceMinDisplay(e.target.value);
                }}
                onBlur={(e) => {
                  const raw = e.target.value.replace(/\D/g, "");
                  handleInputChange("priceMin", raw);
                }}
                onFocus={() => {
                  setOpenDropdown(openDropdown === "priceMin" ? null : "priceMin");
                  const unformatted = priceMinDisplay.replace(/[^0-9]/g, "");
                  setPriceMinDisplay(unformatted);
                }}
                className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm font-bold text-gray-900 focus:outline-none focus:border-[#E4000A] focus:ring-1 focus:ring-[#E4000A] transition-colors duration-200"
                inputMode="numeric"
                aria-label="Minimum price"
                aria-haspopup="listbox"
                aria-expanded={openDropdown === "priceMin"}
              />
              {openDropdown === "priceMin" && (
                <div className={`absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-lg mt-1 z-50 max-h-48 overflow-y-auto ${scrollbarStyles}`} role="listbox">
                  <div className="flex flex-col">
                    <button
                      type="button"
                      className="px-4 py-2.5 text-left text-sm font-bold text-gray-900 hover:bg-[#E4000A]/5 active:bg-[#E4000A]/10 border-b border-gray-100 flex items-center justify-between transition-colors"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleInputChange("priceMin", "");
                        setOpenDropdown(null);
                      }}
                      role="option"
                    >
                      <span>No Min</span>
                      {!filters.priceMin && (
                        <span className="w-3 h-3 rounded-full border-2 border-[#E4000A] bg-[#E4000A]" />
                      )}
                    </button>
                    {Array.from(priceOptions).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleInputChange("priceMin", option);
                          setOpenDropdown(null);
                        }}
                        className="px-4 py-2.5 text-left text-sm font-medium text-gray-700 hover:bg-[#E4000A]/5 active:bg-[#E4000A]/10 border-b border-gray-50 last:border-b-0 flex items-center justify-between transition-colors"
                        role="option"
                        aria-selected={filters.priceMin === option}
                      >
                        <span>S${parseInt(option).toLocaleString()}</span>
                        {filters.priceMin === option && (
                          <span className="w-3 h-3 rounded-full border-2 border-[#E4000A] bg-[#E4000A]" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="relative">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1 block">Maximum</label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-gray-500 font-bold text-sm pointer-events-none z-10">
                S$
              </span>
              <input
                type="text"
                placeholder="Max"
                value={priceMaxDisplay}
                onChange={(e) => {
                  setPriceMaxDisplay(e.target.value);
                }}
                onBlur={(e) => {
                  const raw = e.target.value.replace(/\D/g, "");
                  handleInputChange("priceMax", raw);
                }}
                onFocus={() => {
                  setOpenDropdown(openDropdown === "priceMax" ? null : "priceMax");
                  const unformatted = priceMaxDisplay.replace(/[^0-9]/g, "");
                  setPriceMaxDisplay(unformatted);
                }}
                className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm font-bold text-gray-900 focus:outline-none focus:border-[#E4000A] focus:ring-1 focus:ring-[#E4000A] transition-colors duration-200"
                inputMode="numeric"
                aria-label="Maximum price"
                aria-haspopup="listbox"
                aria-expanded={openDropdown === "priceMax"}
              />
              {openDropdown === "priceMax" && (
                <div className={`absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-lg mt-1 z-50 max-h-48 overflow-y-auto ${scrollbarStyles}`} role="listbox">
                  <div className="flex flex-col">
                    <button
                      type="button"
                      className="px-4 py-2.5 text-left text-sm font-bold text-gray-900 hover:bg-[#E4000A]/5 active:bg-[#E4000A]/10 border-b border-gray-100 flex items-center justify-between transition-colors"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleInputChange("priceMax", "");
                        setOpenDropdown(null);
                      }}
                      role="option"
                    >
                      <span>No Max</span>
                      {!filters.priceMax && (
                        <span className="w-3 h-3 rounded-full border-2 border-[#E4000A] bg-[#E4000A]" />
                      )}
                    </button>
                    {Array.from(priceOptions).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleInputChange("priceMax", option);
                          setOpenDropdown(null);
                        }}
                        className="px-4 py-2.5 text-left text-sm font-medium text-gray-700 hover:bg-[#E4000A]/5 active:bg-[#E4000A]/10 border-b border-gray-50 last:border-b-0 flex items-center justify-between transition-colors"
                        role="option"
                        aria-selected={filters.priceMax === option}
                      >
                        <span>S${parseInt(option).toLocaleString()}</span>
                        {filters.priceMax === option && (
                          <span className="w-3 h-3 rounded-full border-2 border-[#E4000A] bg-[#E4000A]" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </fieldset>

      {/* MRT */}
      <MRTSearchableSelect
        label="Near MRT"
        icon={<Train size={16} className="text-[#E4000A]" />}
        open={openDropdown === "mrt"}
        onToggle={() => setOpenDropdown(openDropdown === "mrt" ? null : "mrt")}
        options={mrtStations}
        value={filters.mrt}
        onSelect={(selectedMrt) => handleCheckboxToggle("mrt", selectedMrt)}
        searchQuery={mrtSearchQuery}
        onSearchChange={setMrtSearchQuery}
      />

      <div className="h-px bg-gray-200" />

      {/* TENURE */}
      <CustomSelect
        label="Tenure"
        icon={<Home size={16} className="text-[#E4000A]" />}
        open={openDropdown === "tenure"}
        onToggle={() =>
          setOpenDropdown(openDropdown === "tenure" ? null : "tenure")
        }
        options={tenures}
        value={filters.tenure}
        onSelect={(value) => handleSelectChange("tenure", value)}
      />

      {/* BEDROOMS */}
      <FilterGroup title="Bedrooms" icon={<BedDouble size={16} className="text-[#E4000A]" />}>
        {Array.from(bedroomOptions).map((bed) => (
          <Checkbox
            key={bed}
            label={`${bed}+`}
            groupId="bedrooms"
            checked={filters.bedrooms.includes(bed)}
            onChange={() => handleSelectChange("bedrooms", bed)}
          />
        ))}
      </FilterGroup>

      {/* BATHROOMS */}
      <FilterGroup title="Bathrooms" icon={<BedDouble size={16} className="text-[#E4000A]" />}>
        {Array.from(bathroomOptions).map((bath) => (
          <Checkbox
            key={bath}
            label={`${bath}+`}
            groupId="bathrooms"
            checked={filters.bathrooms.includes(bath)}
            onChange={() => handleSelectChange("bathrooms", bath)}
          />
        ))}
      </FilterGroup>

      {/* LAND SIZE */}
      <fieldset className="space-y-3">
        <legend className="text-sm font-bold text-gray-900 flex items-center gap-2 mb-2">
          <Ruler size={16} className="text-[#E4000A]" />
          Land Size
        </legend>
        <div className="grid grid-cols-1 xs:grid-cols-2 gap-3">
          <div className="relative">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1 block">Minimum</label>
            <div className="relative">
              <span className="absolute right-3 top-2.5 text-gray-500 font-bold text-sm pointer-events-none z-10">
                sqft
              </span>
              <input
                type="text"
                placeholder="Min"
                value={landSizeMinDisplay}
                onChange={(e) => {
                  setLandSizeMinDisplay(e.target.value);
                }}
                onBlur={(e) => {
                  const raw = e.target.value.replace(/\D/g, "");
                  handleInputChange("landSizeMin", raw);
                }}
                onFocus={() => {
                  setOpenDropdown(
                    openDropdown === "landSizeMin" ? null : "landSizeMin",
                  );
                  const unformatted = landSizeMinDisplay.replace(/[^0-9]/g, "");
                  setLandSizeMinDisplay(unformatted);
                }}
                className="w-full pl-4 pr-11 py-2.5 border border-gray-300 rounded-lg text-sm font-bold text-gray-900 focus:outline-none focus:border-[#E4000A] focus:ring-1 focus:ring-[#E4000A] transition-colors duration-200"
                inputMode="numeric"
                aria-label="Minimum land size"
                aria-haspopup="listbox"
                aria-expanded={openDropdown === "landSizeMin"}
              />
              {openDropdown === "landSizeMin" && (
                <div className={`absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-lg mt-1 z-50 max-h-48 overflow-y-auto ${scrollbarStyles}`} role="listbox">
                  <div className="flex flex-col">
                    <button
                      type="button"
                      className="px-4 py-2.5 text-left text-sm font-bold text-gray-900 hover:bg-[#E4000A]/5 active:bg-[#E4000A]/10 border-b border-gray-100 flex items-center justify-between transition-colors"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleInputChange("landSizeMin", "");
                        setOpenDropdown(null);
                      }}
                      role="option"
                    >
                      <span>No Min</span>
                      {!filters.landSizeMin && (
                        <span className="w-3 h-3 rounded-full border-2 border-[#E4000A] bg-[#E4000A]" />
                      )}
                    </button>
                    {Array.from(landSizeOptions).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleInputChange("landSizeMin", option);
                          setOpenDropdown(null);
                        }}
                        className="px-4 py-2.5 text-left text-sm font-medium text-gray-700 hover:bg-[#E4000A]/5 active:bg-[#E4000A]/10 border-b border-gray-50 last:border-b-0 flex items-center justify-between transition-colors"
                        role="option"
                        aria-selected={filters.landSizeMin === option}
                      >
                        <span>{parseInt(option).toLocaleString()} sqft</span>
                        {filters.landSizeMin === option && (
                          <span className="w-3 h-3 rounded-full border-2 border-[#E4000A] bg-[#E4000A]" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="relative">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1 block">Maximum</label>
            <div className="relative">
              <span className="absolute right-3 top-2.5 text-gray-500 font-bold text-sm pointer-events-none z-10">
                sqft
              </span>
              <input
                type="text"
                placeholder="Max"
                value={landSizeMaxDisplay}
                onChange={(e) => {
                  setLandSizeMaxDisplay(e.target.value);
                }}
                onBlur={(e) => {
                  const raw = e.target.value.replace(/\D/g, "");
                  handleInputChange("landSizeMax", raw);
                }}
                onFocus={() => {
                  setOpenDropdown(
                    openDropdown === "landSizeMax" ? null : "landSizeMax",
                  );
                  const unformatted = landSizeMaxDisplay.replace(/[^0-9]/g, "");
                  setLandSizeMaxDisplay(unformatted);
                }}
                className="w-full pl-4 pr-11 py-2.5 border border-gray-300 rounded-lg text-sm font-bold text-gray-900 focus:outline-none focus:border-[#E4000A] focus:ring-1 focus:ring-[#E4000A] transition-colors duration-200"
                inputMode="numeric"
                aria-label="Maximum land size"
                aria-haspopup="listbox"
                aria-expanded={openDropdown === "landSizeMax"}
              />
              {openDropdown === "landSizeMax" && (
                <div className={`absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-lg mt-1 z-50 max-h-48 overflow-y-auto ${scrollbarStyles}`} role="listbox">
                  <div className="flex flex-col">
                    <button
                      type="button"
                      className="px-4 py-2.5 text-left text-sm font-bold text-gray-900 hover:bg-[#E4000A]/5 active:bg-[#E4000A]/10 border-b border-gray-100 flex items-center justify-between transition-colors"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleInputChange("landSizeMax", "");
                        setOpenDropdown(null);
                      }}
                      role="option"
                    >
                      <span>No Max</span>
                      {!filters.landSizeMax && (
                        <span className="w-3 h-3 rounded-full border-2 border-[#E4000A] bg-[#E4000A]" />
                      )}
                    </button>
                    {Array.from(landSizeOptions).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleInputChange("landSizeMax", option);
                          setOpenDropdown(null);
                        }}
                        className="px-4 py-2.5 text-left text-sm font-medium text-gray-700 hover:bg-[#E4000A]/5 active:bg-[#E4000A]/10 border-b border-gray-50 last:border-b-0 flex items-center justify-between transition-colors"
                        role="option"
                        aria-selected={filters.landSizeMax === option}
                      >
                        <span>{parseInt(option).toLocaleString()} sqft</span>
                        {filters.landSizeMax === option && (
                          <span className="w-3 h-3 rounded-full border-2 border-[#E4000A] bg-[#E4000A]" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </fieldset>

      {/* FACING */}
      <CustomSelect
        label="Facing"
        icon={<Compass size={16} className="text-[#E4000A]" />}
        open={openDropdown === "facing"}
        onToggle={() =>
          setOpenDropdown(openDropdown === "facing" ? null : "facing")
        }
        options={facingOptions}
        value={filters.facing}
        onSelect={(value) => handleSelectChange("facing", value)}
      />

      {/* CONDITION */}
      <CustomSelect
        label="Condition"
        icon={<Zap size={16} className="text-[#E4000A]" />}
        open={openDropdown === "condition"}
        onToggle={() =>
          setOpenDropdown(openDropdown === "condition" ? null : "condition")
        }
        options={conditions}
        value={filters.condition}
        onSelect={(value) => handleSelectChange("condition", value)}
      />

      <div className="h-px bg-gray-200" />

      {/* AMENITIES */}
      <FilterGroup title="Amenities">
        {[
          { label: "Lift", icon: <Zap size={14} className="text-[#E4000A]" /> },
          { label: "Pool", icon: <Waves size={14} className="text-[#E4000A]" /> },
          { label: "Granny Room", icon: <Home size={14} className="text-[#E4000A]" /> },
        ].map((amenity) => (
          <Checkbox
            key={amenity.label}
            label={amenity.label}
            groupId="amenities"
            icon={amenity.icon}
            checked={filters.amenities.includes(amenity.label)}
            onChange={() => handleCheckboxToggle("amenities", amenity.label)}
          />
        ))}
      </FilterGroup>

      <div className="h-px bg-gray-200" />

      {isAgent && (
        <>
          {/* OPEN TO COBROKE */}
          <FilterGroup title="Open to Cobroke">
            <Checkbox
              label="Accept Cobroke Commissions"
              groupId="openToCobroke"
              checked={filters.openToCobroke}
              onChange={() =>
                setFilters((prev) => ({
                  ...prev,
                  openToCobroke: !prev.openToCobroke,
                }))
              }
            />
          </FilterGroup>

          <div className="h-px bg-gray-200" />
        </>
      )}

      {/* ACTIONS */}
      <div className="grid grid-cols-2 gap-3 pt-2">
        <button
          onClick={handleClear}
          className="flex items-center justify-center gap-2 px-4 py-3 border border-gray-300 rounded-lg text-sm font-semibold text-gray-700 bg-white hover:bg-gray-50 active:bg-gray-100 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#E4000A] focus:ring-offset-2"
          aria-label="Clear all filters"
        >
          <X size={18} aria-hidden="true" className="text-gray-500" />
          <span className="hidden sm:inline">Clear</span>
        </button>
        <button
          onClick={handleApply}
          className="flex items-center justify-center px-4 py-3 rounded-lg text-sm font-semibold text-white transition-opacity duration-200 hover:opacity-90 active:opacity-100 focus:outline-none focus:ring-2 focus:ring-[#E4000A] focus:ring-offset-2 shadow-sm"
          style={{ backgroundColor: "#E4000A" }}
          aria-label="Apply selected filters"
        >
          Apply
        </button>
      </div>
    </aside>
  );
};

export default ListingFilters;

/* ========== MRT SEARCHABLE SELECT ========== */

const MRTSearchableSelect: FC<MRTSearchableSelectProps> = ({
  label,
  icon,
  options,
  open,
  onToggle,
  value,
  onSelect,
  searchQuery,
  onSearchChange,
}): ReactNode => {
  const filteredOptions = Array.from(options).filter((opt) =>
    opt.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const selectedArray = Array.isArray(value) ? value : [];

  return (
    <div className="relative">
      <button
        onClick={() => {
          onToggle();
          if (open) onSearchChange("");
        }}
        className={`w-full flex items-center justify-between px-4 py-2.5 border rounded-lg text-left transition-all duration-200 focus:outline-none focus:border-[#E4000A] focus:ring-1 focus:ring-[#E4000A] text-sm font-medium ${
          open ? "border-[#E4000A] bg-[#E4000A]/5 text-[#E4000A]" : "border-gray-300 text-gray-900 hover:border-[#E4000A]/50"
        }`}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`Select ${label}`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {icon && <span className="flex-shrink-0">{icon}</span>}
          <span
            className={`truncate ${!selectedArray.length ? "text-gray-500" : "font-bold text-gray-900"}`}
          >
            {selectedArray.length > 0
              ? `${selectedArray.length} selected`
              : label}
          </span>
        </span>
        <ChevronDown
          size={16}
          className={`transition-transform duration-300 flex-shrink-0 ${
            open ? "rotate-180 text-[#E4000A]" : "text-gray-400"
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          className="absolute z-50 mt-2 w-full bg-white border border-gray-200 rounded-xl shadow-lg flex flex-col max-h-80 overflow-hidden"
          role="listbox"
        >
          <div className="p-2 border-b border-gray-100 bg-gray-50">
             <input
               type="text"
               placeholder="Search MRT..."
               value={searchQuery}
               onChange={(e) => onSearchChange(e.target.value)}
               className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm font-medium focus:outline-none focus:border-[#E4000A] focus:ring-1 focus:ring-[#E4000A] bg-white transition-colors"
               aria-label="Search MRT stations"
             />
          </div>
          <div className={`overflow-y-auto ${scrollbarStyles}`}>
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => (
                <label
                  key={opt}
                  className="flex items-center px-4 py-3 text-left text-sm font-medium hover:bg-[#E4000A]/5 transition-colors duration-150 cursor-pointer border-b border-gray-50 last:border-b-0"
                  role="option"
                  aria-selected={selectedArray.includes(opt)}
                >
                  <input
                    type="checkbox"
                    checked={selectedArray.includes(opt)}
                    onChange={() => onSelect(opt)}
                    className="w-4 h-4 text-[#E4000A] rounded border-gray-300 focus:ring-[#E4000A] cursor-pointer"
                    aria-label={`Select ${opt}`}
                  />
                  <span className={`ml-3 ${selectedArray.includes(opt) ? "text-[#E4000A] font-bold" : "text-gray-700"}`}>{opt}</span>
                </label>
              ))
            ) : (
              <div className="px-4 py-4 text-sm font-medium text-gray-500 text-center">
                No MRT stations found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/* ========== PROPERTY TYPE DROPDOWN ========== */

const PropertyTypeDropdown: FC<PropertyTypeDropdownProps> = ({
  label,
  icon,
  options,
  open,
  onToggle,
  value,
  onSelect,
}): ReactNode => {
  const selectedArray = Array.isArray(value) ? value : [];

  return (
    <div className="relative">
      <button
        onClick={onToggle}
        className={`w-full flex items-center justify-between px-4 py-2.5 border rounded-lg text-left transition-all duration-200 focus:outline-none focus:border-[#E4000A] focus:ring-1 focus:ring-[#E4000A] text-sm font-medium ${
          open ? "border-[#E4000A] bg-[#E4000A]/5 text-[#E4000A]" : "border-gray-300 text-gray-900 hover:border-[#E4000A]/50"
        }`}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`Select ${label}`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {icon && <span className="flex-shrink-0">{icon}</span>}
          <span
            className={`truncate ${!selectedArray.length ? "text-gray-500" : "font-bold text-gray-900"}`}
          >
            {selectedArray.length > 0 ? selectedArray.join(", ") : label}
          </span>
        </span>
        <ChevronDown
          size={16}
          className={`transition-transform duration-300 flex-shrink-0 ${
            open ? "rotate-180 text-[#E4000A]" : "text-gray-400"
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          className={`absolute z-50 mt-2 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-72 overflow-y-auto ${scrollbarStyles}`}
          role="listbox"
        >
          {Object.entries(options).map(([category, subOptions]) => (
            <div key={category}>
              <div className="sticky top-0 bg-gray-50 px-4 py-2.5 font-bold text-xs uppercase tracking-wider text-gray-500 border-b border-gray-200 shadow-sm z-10">
                {category}
              </div>
              {subOptions.map((option) => (
                <label
                  key={option}
                  className="flex items-center px-6 py-3 text-left text-sm font-medium hover:bg-[#E4000A]/5 transition-colors duration-150 cursor-pointer border-b border-gray-50 last:border-b-0"
                  role="option"
                  aria-selected={selectedArray.includes(option)}
                >
                  <input
                    type="checkbox"
                    checked={selectedArray.includes(option)}
                    onChange={() => onSelect(option)}
                    className="w-4 h-4 text-[#E4000A] rounded border-gray-300 focus:ring-[#E4000A] cursor-pointer"
                    aria-label={`Select ${option}`}
                  />
                  <span className={`ml-3 ${selectedArray.includes(option) ? "text-[#E4000A] font-bold" : "text-gray-700"}`}>{option}</span>
                </label>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ========== CUSTOM SELECT ========== */

const CustomSelect: FC<CustomSelectProps> = ({
  label,
  icon,
  options,
  open,
  onToggle,
  value,
  onSelect,
  onChange,
}): ReactNode => {
  const isMultiSelect = Array.isArray(value);
  const selectedArray = isMultiSelect ? value : [];

  const handleClick = (opt: string): void => {
    if (isMultiSelect) {
      if (onSelect) onSelect(opt);
    } else {
      if (onChange) {
        onChange({ target: { value: opt } } as ChangeEvent<HTMLInputElement>);
      } else if (onSelect) {
        onSelect(opt);
      }
    }
  };

  return (
    <div className="relative">
      <button
        onClick={onToggle}
        className={`w-full flex items-center justify-between px-4 py-2.5 border rounded-lg text-left transition-all duration-200 focus:outline-none focus:border-[#E4000A] focus:ring-1 focus:ring-[#E4000A] text-sm font-medium ${
          open ? "border-[#E4000A] bg-[#E4000A]/5 text-[#E4000A]" : "border-gray-300 text-gray-900 hover:border-[#E4000A]/50"
        }`}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`Select ${label}`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {icon && <span className="flex-shrink-0">{icon}</span>}
          <span
            className={`truncate ${!value || (isMultiSelect && selectedArray.length === 0) ? "text-gray-500" : "font-bold text-gray-900"}`}
          >
            {isMultiSelect
              ? selectedArray.length > 0
                ? `${selectedArray.length} selected`
                : label
              : value || label}
          </span>
        </span>
        <ChevronDown
          size={16}
          className={`transition-transform duration-300 flex-shrink-0 ${
            open ? "rotate-180 text-[#E4000A]" : "text-gray-400"
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          className={`absolute z-50 mt-2 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-64 overflow-y-auto ${scrollbarStyles}`}
          role="listbox"
        >
          {Array.from(options).map((opt) =>
            isMultiSelect ? (
              <label
                key={opt}
                className="flex items-center px-4 py-3 text-left text-sm font-medium hover:bg-[#E4000A]/5 transition-colors duration-150 cursor-pointer border-b border-gray-50 last:border-b-0"
                role="option"
                aria-selected={selectedArray.includes(opt)}
              >
                <input
                  type="checkbox"
                  checked={selectedArray.includes(opt)}
                  onChange={() => handleClick(opt)}
                  className="w-4 h-4 text-[#E4000A] rounded border-gray-300 focus:ring-[#E4000A] cursor-pointer"
                  aria-label={`Select ${opt}`}
                />
                <span className={`ml-3 ${selectedArray.includes(opt) ? "text-[#E4000A] font-bold" : "text-gray-700"}`}>{opt}</span>
              </label>
            ) : (
              <button
                key={opt}
                type="button"
                onClick={() => handleClick(opt)}
                role="option"
                aria-selected={value === opt}
                className={`w-full px-4 py-3 text-left text-sm font-medium hover:bg-[#E4000A]/5 active:bg-[#E4000A]/10 transition-colors duration-150 cursor-pointer border-b border-gray-50 last:border-b-0 ${
                  value === opt
                    ? "bg-[#E4000A]/5 text-[#E4000A] font-bold"
                    : "text-gray-700"
                }`}
              >
                {opt}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
};

/* ========== FILTER GROUP ========== */

const FilterGroup: FC<FilterGroupProps> = ({ title, icon, children }): ReactNode => {
  return (
    <fieldset>
      <legend className="flex flex-wrap items-center gap-2 text-sm font-bold text-gray-900 mb-3">
        {icon && (
          <span className="flex-shrink-0">
            {icon}
          </span>
        )}
        {title}
      </legend>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">{children}</div>
    </fieldset>
  );
};

/* ========== CUSTOM CHECKBOX ========== */

const Checkbox: FC<CheckboxProps> = ({ label, icon, groupId = "default", checked, onChange }): ReactNode => {
  const id = `checkbox-${groupId}-${label.toLowerCase().replace(/[^\w]/g, "")}`;

  return (
    <label
      htmlFor={id}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg border cursor-pointer transition-all duration-200 text-sm ${
        checked
          ? "border-[#E4000A] bg-[#E4000A]/5"
          : "border-gray-200 bg-white hover:border-[#E4000A]/50"
      }`}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="sr-only peer"
        aria-label={label}
      />
      <div
        className={`w-5 h-5 border rounded flex items-center justify-center transition-all duration-200 flex-shrink-0 ${
          checked ? "border-[#E4000A] bg-[#E4000A] shadow-sm" : "border-gray-300 bg-white"
        }`}
      >
        {checked && (
          <svg
            className="w-3.5 h-3.5 text-white"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </div>
      {icon && <span className="flex-shrink-0">{icon}</span>}
      <span className={`font-medium truncate ${checked ? "text-[#E4000A] font-bold" : "text-gray-700"}`}>
        {label}
      </span>
    </label>
  );
};