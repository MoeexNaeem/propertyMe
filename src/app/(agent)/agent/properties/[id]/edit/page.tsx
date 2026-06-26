"use client";

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  ChangeEvent,
  FormEvent,
  ReactNode,
} from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import {
  Upload,
  Home,
  MapPin,
  ImagePlus,
  X,
  ChevronDown,
  AlertCircle,
  CheckCircle2,
  Loader,
  ArrowLeft,
  Trash2,
  Video,
} from "lucide-react";
import imageCompression from "browser-image-compression";

// ─── Constants ────────────────────────────────────────────────────────────────
const MAX_MEDIA_FILES = 20;
const MAX_IMAGE_SIZE = 20 * 1024 * 1024; // 20 MB (before compression)
const MAX_VIDEO_SIZE = 100 * 1024 * 1024; // 100 MB
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];
const ALLOWED_ALL_TYPES = [...ALLOWED_IMAGE_TYPES, ...ALLOWED_VIDEO_TYPES];

const LANDED_TYPES = [
  "Terraced House",
  "Detached / Bungalow",
  "Semi-Detached House",
  "Corner Terrace",
  "Good Class Bungalow",
  "Cluster House",
  "Shophouse",
  "Land Only",
  "Town House",
  "Conservation House",
];
const CONDO_TYPES = [
  "Condominium",
  "Apartment",
  "Walk-up",
  "Executive Condominium",
];

const isLanded = (t: string) => LANDED_TYPES.includes(t);
const isCondo = (t: string) => CONDO_TYPES.includes(t);
const isHDB = (t: string) => !isLanded(t) && !isCondo(t) && t !== "";

// ─── Interfaces ───────────────────────────────────────────────────────────────
interface UploadedMedia {
  id: string;
  src: string;
  name: string;
  isVideo: boolean;
  isUploaded: boolean;
}

interface ExistingMedia {
  id: string;
  src: string;
  name: string;
  isVideo: boolean;
  isExisting: boolean;
}

interface PropertyFormData {
  listingType: string;
  propertyTitle: string;
  price: string;
  psf: string;
  bedrooms: string;
  bathrooms: string;
  landSize: string;
  builtUp: string;
  propertyType: string;
  numberOfStoreys: string;
  condition: string;
  tenure: string;
  facing: string;
  plotShape: string;
  numberOfParkingLots: string;
  landElevation: string;
  nearMrt: string;
  district: string;
  postalCode: string;
  location: string;
  houseNumber: string;
  streetName: string;
  unitNumber: string;
  blkStreetName: string;
  amenities: string[];
  description: string;
  thingsToNote: string;
  openToCobroke: boolean;
  cobrokeToListerPct: string;
  cobrokeToCobrokePct: string;
}

interface SubmitStatus {
  type: "success" | "error";
  message: string;
}

interface CustomDropdownProps {
  label: string;
  options: (string | { isCategory: boolean; name: string })[];
  value: string;
  onChange: (e: ChangeEvent<HTMLSelectElement>) => void;
  name: string;
  required?: boolean;
  hasSearch?: boolean;
}

interface FetchedProperty {
  listingType?: string;
  propertyTitle?: string;
  price?: number;
  psf?: number;
  bedrooms?: number;
  bathrooms?: number;
  landSize?: number;
  builtUp?: number;
  propertyType?: string;
  numberOfStoreys?: number;
  condition?: string;
  tenure?: string;
  facing?: string;
  plotShape?: string;
  numberOfParkingLots?: number;
  landElevation?: string;
  nearMrt?: string;
  district?: string;
  postalCode?: string;
  location?: string;
  houseNumber?: string;
  streetName?: string;
  unitNumber?: string;
  blkStreetName?: string;
  amenities?: string[];
  description?: string;
  thingsToNote?: string;
  openToCobroke?: boolean;
  cobrokeToListerPct?: string;
  cobrokeToCobrokePct?: string;
  images?: string[];
}

interface AuthUser {
  role: string;
}

// ─── Dropdown component (defined outside main to avoid recreation) ────────────
function CustomDropdown({
  label,
  options,
  value,
  onChange,
  name,
  hasSearch = false,
}: CustomDropdownProps): ReactNode {
  const [openDropdown, setOpenDropdownLocal] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const filteredOptions = options.filter((opt) => {
    if (typeof opt === "object" && opt.isCategory) return true;
    if (hasSearch && typeof opt === "string")
      return opt.toLowerCase().includes(searchQuery.toLowerCase());
    return true;
  });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setOpenDropdownLocal(null);
      }
    };
    if (openDropdown === name) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
    return () => {};
  }, [openDropdown, name]);

  const isOpen = openDropdown === name;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpenDropdownLocal(isOpen ? null : name)}
        className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl text-left text-gray-900 hover:border-gray-400 focus:border-red-500 focus:ring-2 focus:ring-red-500 transition flex justify-between items-center"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className="font-medium truncate">{value || label}</span>
        <ChevronDown
          size={18}
          className={`transition text-gray-600 flex-shrink-0 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div
          className={`absolute top-full left-0 right-0 bg-white border border-gray-300 rounded-xl shadow-lg mt-1 z-50 ${
            hasSearch
              ? "max-h-96 overflow-hidden flex flex-col"
              : "max-h-64 overflow-y-auto"
          }`}
          role="listbox"
        >
          {hasSearch && (
            <div className="p-3 border-b border-gray-200 sticky top-0 bg-white">
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 transition"
                autoFocus
              />
            </div>
          )}
          <div className={hasSearch ? "overflow-y-auto flex-1" : ""}>
            {filteredOptions.map((option, i) => {
              if (typeof option === "object" && option.isCategory) {
                return (
                  <div
                    key={`cat-${option.name}`}
                    className="px-4 py-2 bg-gray-100 text-gray-700 font-semibold text-sm sticky top-0 border-b border-gray-200"
                  >
                    {option.name}
                  </div>
                );
              }
              const optStr = typeof option === "string" ? option : "";
              return (
                <button
                  key={optStr}
                  type="button"
                  onClick={() => {
                    onChange({
                      target: { name, value: optStr },
                    } as ChangeEvent<HTMLSelectElement>);
                    setSearchQuery("");
                    setOpenDropdownLocal(null);
                  }}
                  className={`w-full px-4 py-3 text-left hover:bg-gray-50 transition ${
                    value === optStr
                      ? "bg-red-50 text-red-600 font-semibold"
                      : "text-gray-900"
                  }`}
                  role="option"
                  aria-selected={value === optStr}
                >
                  {optStr}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function EditPropertyPage(): ReactNode {
  const router = useRouter();
  const params = useParams();
  const propertyId = params.id as string;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Auth & UI States
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [submitStatus, setSubmitStatus] = useState<SubmitStatus | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Media Upload States
  const [uploadedMedia, setUploadedMedia] = useState<UploadedMedia[]>([]);
  const [existingMedia, setExistingMedia] = useState<ExistingMedia[]>([]);
  const [isUploadingMedia, setIsUploadingMedia] = useState<boolean>(false);

  // Form Data
  const [formData, setFormData] = useState<PropertyFormData>({
    listingType: "For Sale",
    propertyTitle: "",
    price: "",
    psf: "",
    bedrooms: "",
    bathrooms: "",
    landSize: "",
    builtUp: "",
    propertyType: "",
    numberOfStoreys: "",
    condition: "",
    tenure: "",
    facing: "",
    plotShape: "",
    numberOfParkingLots: "",
    landElevation: "",
    nearMrt: "",
    district: "",
    postalCode: "",
    location: "",
    houseNumber: "",
    streetName: "",
    unitNumber: "",
    blkStreetName: "",
    amenities: [],
    description: "",
    thingsToNote: "",
    openToCobroke: false,
    cobrokeToListerPct: "",
    cobrokeToCobrokePct: "",
  });

  // ── Static option arrays ──
  const propertyTypes: (string | { isCategory: boolean; name: string })[] = [
    { isCategory: true, name: "Condo" },
    "Condominium",
    "Apartment",
    "Walk-up",
    "Executive Condominium",
    { isCategory: true, name: "Landed" },
    "Terraced House",
    "Detached / Bungalow",
    "Semi-Detached House",
    "Corner Terrace",
    "Good Class Bungalow",
    "Cluster House",
    "Shophouse",
    "Land Only",
    "Town House",
    "Conservation House",
    { isCategory: true, name: "HDB" },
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
  ];

  const conditions = ["Brand New", "Renovated", "Original"] as const;
  const tenures = [
    "Freehold",
    "9999-year Leasehold",
    "999-year Leasehold",
    "110-year Leasehold",
    "103-year Leasehold",
    "99-year Leasehold",
    "Unknown Tenure",
  ] as const;
  const facings = [
    "North",
    "North East",
    "North West",
    "South",
    "South East",
    "South West",
    "East",
    "West",
  ] as const;
  const plotShapes = [
    "Rectangular",
    "Triangular",
    "Trapezoid",
    "Others",
  ] as const;
  const elevations = ["Flat", "Elevated", "Sunken"] as const;
  const bedroomOpts = ["1", "2", "3", "4", "5", "6", "7", "8+"] as const;
  const bathroomOpts = ["1", "2", "3", "4", "5", "6", "7", "8+"] as const;
  const amenitiesOptions = ["Lift", "Pool", "Granny Room"] as const;

  const districts = [
    "D01 Boat Quay / Raffles Place / Marina",
    "D02 Chinatown / Tanjong Pagar",
    "D03 Alexandra / Commonwealth",
    "D04 Harbourfront / Telok Blangah",
    "D05 Buona Vista / West Coast / Clementi New Town",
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
  ] as const;

  const mrtStations = [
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
    "CC31 Cantonment MRT",
    "CC32 Prince Edward Road MRT",
    "CE1/DT16 Bayfront MRT",
    "CE2/NS27/TE20 Marina Bay MRT",
    "DT1/BP6 Bukit Panjang MRT",
    "DT2 Cashew MRT",
    "DT3 Hillview MRT",
    "DT5 Beauty World MRT",
    "DT6 King Albert Park MRT",
    "DT7 Sixth Avenue MRT",
    "DT8 Tan Kah Kee MRT",
    "DT9/CC19 Botanic Gardens MRT",
    "DT10/TE11 Stevens MRT",
    "DT11/NS21 Newton MRT",
    "DT12/NE7 Little India MRT",
    "DT13 Rochor MRT",
    "DT14/EW12 Bugis MRT",
    "DT15/CC4 Promenade MRT",
    "DT16/CE1 Bayfront MRT",
    "DT17 Downtown MRT",
    "DT18 Telok Ayer MRT",
    "DT19/NE4 Chinatown MRT",
    "DT20 Fort Canning MRT",
    "DT21 Bencoolen MRT",
    "DT22 Jalan Besar MRT",
    "DT23 Bendemeer MRT",
    "DT24 Geylang Bahru MRT",
    "DT25 Mattar MRT",
    "DT26/CC10 MacPherson MRT",
    "DT27 Ubi MRT",
    "DT28 Kaki Bukit MRT",
    "DT29 Bedok North MRT",
    "DT30 Bedok Reservoir MRT",
    "DT31 Tampines West MRT",
    "DT32/EW2 Tampines MRT",
    "DT33 Tampines East MRT",
    "DT34 Upper Changi MRT",
    "DT35/CG1 Expo MRT",
    "DT36 Xilin MRT",
    "DT37/TE31 Sungei Bedok MRT",
    "TE1 Woodlands North MRT",
    "TE2/NS9 Woodlands MRT",
    "TE3 Woodlands South MRT",
    "TE4 Springleaf MRT",
    "TE5 Lentor MRT",
    "TE6 Mayflower MRT",
    "TE7/CR13 Bright Hill MRT",
    "TE8 Upper Thomson MRT",
    "TE9/CC17 Caldecott MRT",
    "TE10 Mount Pleasant MRT",
    "TE11/DT10 Stevens MRT",
    "TE12 Napier MRT",
    "TE13 Orchard Boulevard MRT",
    "TE14/NS22 Orchard MRT",
    "TE15 Great World MRT",
    "TE16 Havelock MRT",
    "TE17/EW16/NE3 Outram Park MRT",
    "TE18 Maxwell MRT",
    "TE19 Shenton Way MRT",
    "TE20/NS27/CE2 Marina Bay MRT",
    "TE22 Gardens by the Bay MRT",
    "TE23 Tanjong Rhu MRT",
    "TE24 Katong Park MRT",
    "TE25 Tanjong Katong MRT",
    "TE26 Marine Parade MRT",
    "TE27 Marine Terrace MRT",
    "TE28 Siglap MRT",
    "TE29 Bayshore MRT",
    "TE30 Bedok South MRT",
    "TE31/DT37 Sungei Bedok MRT",
    "JE1 Tengah Plantation MRT",
    "JE2 Tengah Park MRT",
    "JE3 Bukit Batok West MRT",
    "JE4 Toh Guan MRT",
    "JE5/NS1/EW24 Jurong East MRT",
    "JE6 Jurong Town Hall MRT",
    "JE7 Pandan Reservoir MRT",
    "JS1/NS4/BP1 Choa Chu Kang MRT",
    "JS2 Choa Chu Kang West",
    "JS3 Tengah MRT",
    "JS4 Hong Kah MRT",
    "JS5 Corporation MRT",
    "JS6 Jurong West MRT",
    "JS7 Bahar Junction MRT",
    "JS8/EW27 Boon Lay MRT",
    "JS9 Enterprise MRT",
    "JS10 Tukang MRT",
    "JS11 Jurong Hill MRT",
    "JS12 Jurong Pier MRT",
  ] as const;

  // ── Auth check & fetch property ──
  useEffect((): void => {
    const checkAuthAndFetch = async (): Promise<void> => {
      try {
        const authRes = await fetch("/api/auth/me");
        if (!authRes.ok) {
          router.push("/login");
          return;
        }
        const user = (await authRes.json()) as AuthUser;
        if (user.role !== "agent") {
          router.push("/");
          return;
        }
        setIsAuthenticated(true);

        const propRes = await fetch(`/api/agent/properties/${propertyId}`);
        if (!propRes.ok) throw new Error("Property not found");
        const property = (await propRes.json()) as FetchedProperty;

        setFormData((prev) => ({
          ...prev,
          listingType: property.listingType || "For Sale",
          propertyTitle: property.propertyTitle || "",
          price: property.price?.toString() || "",
          psf: property.psf?.toString() || "",
          bedrooms: property.bedrooms?.toString() || "",
          bathrooms: property.bathrooms?.toString() || "",
          landSize: property.landSize?.toString() || "",
          builtUp: property.builtUp?.toString() || "",
          propertyType: property.propertyType || "",
          numberOfStoreys: property.numberOfStoreys?.toString() || "",
          condition: property.condition || "",
          tenure: property.tenure || "",
          facing: property.facing || "",
          plotShape: property.plotShape || "",
          numberOfParkingLots: property.numberOfParkingLots?.toString() || "",
          landElevation: property.landElevation || "",
          nearMrt: property.nearMrt || "",
          district: property.district || "",
          postalCode: property.postalCode || "",
          location: property.location || "",
          houseNumber: property.houseNumber || "",
          streetName: property.streetName || "",
          unitNumber: property.unitNumber || "",
          blkStreetName: property.blkStreetName || "",
          amenities: property.amenities || [],
          description: property.description || "",
          thingsToNote: property.thingsToNote || "",
          openToCobroke: property.openToCobroke || false,
          cobrokeToListerPct: property.cobrokeToListerPct || "",
          cobrokeToCobrokePct: property.cobrokeToCobrokePct || "",
        }));

        // Load existing images as existing media
        if (property.images && Array.isArray(property.images)) {
          setExistingMedia(
            property.images.map(
              (url: string, idx: number): ExistingMedia => ({
                id: `existing-${idx}`,
                src: url,
                name: `existing-image-${idx}`,
                isVideo: false,
                isExisting: true,
              }),
            ),
          );
        }
      } catch (err: unknown) {
        console.error("Error:", err);
        setSubmitStatus({
          type: "error",
          message: "Failed to load property. Redirecting...",
        });
        setTimeout(() => router.push("/agent/properties"), 2000);
      } finally {
        setIsLoading(false);
      }
    };

    if (propertyId) checkAuthAndFetch();
  }, [propertyId, router]);

  // ── Helpers ──
  const fmtNum = (v: string) =>
    v
      .replace(/[^\d]/g, "")
      .replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  // Auto-calculate PSF = price / landSize
  const calcPSF = useCallback((price: string, landSize: string): string => {
    const p = parseFloat(price.replace(/,/g, ""));
    const l = parseFloat(landSize.replace(/,/g, ""));
    if (!isNaN(p) && !isNaN(l) && l > 0) {
      return (p / l).toFixed(2);
    }
    return "";
  }, []);

  const handleInputChange = useCallback(
    (
      e: ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ): void => {
      const { name, value, type } = e.target as HTMLInputElement;
      const checked = (e.target as HTMLInputElement).checked;
      let finalValue = value;
      if (
        (name === "price" ||
          name === "landSize" ||
          name === "builtUp") &&
        type !== "checkbox"
      ) {
        finalValue = fmtNum(value);
      }
      setFormData((prev) => {
        const updated = {
          ...prev,
          [name]: type === "checkbox" ? checked : finalValue,
        };
        // Auto-recalculate PSF when price or landSize changes
        if (name === "price" || name === "landSize") {
          const newPrice = name === "price" ? finalValue : prev.price;
          const newLandSize = name === "landSize" ? finalValue : prev.landSize;
          updated.psf = calcPSF(newPrice, newLandSize);
        }
        return updated;
      });
    },
    [calcPSF],
  );

  const toggleAmenity = useCallback((amenity: string): void => {
    setFormData((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  }, []);

  // ── Bunny Storage upload with compression for images ──
  const uploadFile = async (file: File): Promise<string> => {
    const fd = new FormData();
    let fileToUpload: File | Blob = file;
    // Filename to send to the server — defaults to the original file's name.
    let uploadName = file.name;

    if (ALLOWED_IMAGE_TYPES.includes(file.type)) {
      try {
        fileToUpload = await imageCompression(file, {
          maxSizeMB: 1.5,          // target ≤1.5 MB per image
          maxWidthOrHeight: 2400,  // no card or detail page needs more than 2 400 px
          useWebWorker: true,      // non-blocking
          initialQuality: 0.85,   // good quality/size balance
          fileType: "image/webp",  // always output WebP — smaller than JPEG at same quality
          alwaysKeepResolution: false,
        });
        // imageCompression returns a Blob, which has no filename of its own.
        // Without an explicit name here, FormData defaults it to "blob" with
        // no extension, and Bunny Storage ends up saving it as "*.blob" —
        // breaking content-type detection and rendering. Always name the
        // compressed output with a .webp extension to match its real type.
        const baseName = file.name.replace(/\.[^./]+$/, "");
        uploadName = `${baseName || "image"}.webp`;
      } catch {
        fileToUpload = file;
        uploadName = file.name;
      }
    }

    // Third argument is required here — it's what sets the filename Bunny
    // ultimately stores the file under (see note above).
    fd.append("file", fileToUpload, uploadName);

    // Use the internal API route — it holds the correct Bunny.net credentials
    // server-side and avoids any cloud-name / upload-preset mismatch.
    const res = await fetch("/api/upload", {
      method: "POST",
      body: fd,
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({})) as { error?: string };
      throw new Error(errData.error ?? "Upload failed");
    }
    const data = (await res.json()) as { url: string };
    return data.url;
  };

  const handleMediaUpload = async (
    e: ChangeEvent<HTMLInputElement>,
  ): Promise<void> => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const totalCount =
      existingMedia.length + uploadedMedia.length + files.length;
    if (totalCount > MAX_MEDIA_FILES) {
      setSubmitStatus({
        type: "error",
        message: `Maximum ${MAX_MEDIA_FILES} files allowed. You currently have ${existingMedia.length + uploadedMedia.length}.`,
      });
      return;
    }

    setIsUploadingMedia(true);

    // Validate first, then upload all valid files in parallel
    const validFiles: { file: File; mediaId: string; isVideo: boolean }[] = [];
    for (const file of files) {
      if (!ALLOWED_ALL_TYPES.includes(file.type)) {
        setSubmitStatus({ type: "error", message: `Invalid file type: ${file.name}. Allowed: JPEG, PNG, WebP, MP4, MOV, WebM.` });
        continue;
      }
      const isVideo = ALLOWED_VIDEO_TYPES.includes(file.type);
      const maxSize = isVideo ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;
      if (file.size > maxSize) {
        setSubmitStatus({ type: "error", message: `${file.name} exceeds size limit (${isVideo ? "100MB" : "20MB"}).` });
        continue;
      }
      validFiles.push({ file, mediaId: `new-${Date.now()}-${Math.random()}`, isVideo });
    }

    const results = await Promise.all(
      validFiles.map(async ({ file, mediaId, isVideo }) => {
        try {
          const url = await uploadFile(file);
          return { id: mediaId, src: url, name: file.name, isVideo, isUploaded: true } as UploadedMedia;
        } catch {
          setSubmitStatus({ type: "error", message: `Failed to upload ${file.name}. Please try again.` });
          return null;
        }
      })
    );

    const newMedia = results.filter((r): r is UploadedMedia => r !== null);
    setUploadedMedia((prev) => [...prev, ...newMedia]);
    setIsUploadingMedia(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeMedia = useCallback((id: string): void => {
    if (id.startsWith("existing-")) {
      setExistingMedia((prev) => prev.filter((m) => m.id !== id));
    } else {
      setUploadedMedia((prev) => prev.filter((m) => m.id !== id));
    }
  }, []);

  const handleSave = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setIsSaving(true);
    setSubmitStatus(null);

    try {
      if (!formData.propertyTitle) {
        setSubmitStatus({ type: "error", message: "Please fill in Property Title." });
        setIsSaving(false);
        return;
      }
      if (!formData.price) {
        setSubmitStatus({ type: "error", message: "Please fill in Price." });
        setIsSaving(false);
        return;
      }

      const totalMedia = existingMedia.length + uploadedMedia.length;
      if (totalMedia === 0) {
        setSubmitStatus({ type: "error", message: "Please keep or upload at least one image or video." });
        setIsSaving(false);
        return;
      }

      const submitData = {
        ...formData,
        price: parseFloat(formData.price.replace(/,/g, "")),
        psf: formData.psf ? parseFloat(formData.psf.replace(/,/g, "")) : undefined,
        bedrooms: formData.bedrooms ? parseInt(formData.bedrooms, 10) : undefined,
        bathrooms: formData.bathrooms ? parseFloat(formData.bathrooms) : undefined,
        landSize: formData.landSize ? parseFloat(formData.landSize.replace(/,/g, "")) : undefined,
        builtUp: formData.builtUp ? parseFloat(formData.builtUp.replace(/,/g, "")) : undefined,
        numberOfStoreys: formData.numberOfStoreys ? parseFloat(formData.numberOfStoreys) : undefined,
        numberOfParkingLots: formData.numberOfParkingLots ? parseInt(formData.numberOfParkingLots, 10) : undefined,
        images: [
          ...existingMedia.map((m) => m.src),
          ...uploadedMedia.map((m) => m.src),
        ],
      };

      const res = await fetch(`/api/agent/properties/${propertyId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(submitData),
      });

      if (!res.ok) {
        const error = (await res.json()) as { error: string };
        throw new Error(error.error || "Failed to update property");
      }

      setSubmitStatus({ type: "success", message: "Property updated successfully! Redirecting..." });
      setTimeout(() => router.push("/agent/properties"), 2000);
    } catch (err: unknown) {
      console.error("Save error:", err);
      setSubmitStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to update property. Please try again.",
      });
      formRef.current?.scrollIntoView({ behavior: "smooth" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (): Promise<void> => {
    setIsDeleting(true);
    setSubmitStatus(null);
    try {
      const res = await fetch(`/api/agent/properties/${propertyId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete property");
      setSubmitStatus({ type: "success", message: "Property deleted successfully! Redirecting..." });
      setTimeout(() => router.push("/agent/properties"), 2000);
    } catch (err: unknown) {
      console.error("Delete error:", err);
      setSubmitStatus({ type: "error", message: "Failed to delete property. Please try again." });
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  // ── Conditional flags ──
  const landedSelected = isLanded(formData.propertyType);
  const condoOrHDBSelected =
    isCondo(formData.propertyType) ||
    (isHDB(formData.propertyType) && formData.propertyType !== "");

  // ── Loading / Auth guard ──
  if (isAuthenticated === null || isLoading) {
    return (
      <main className="bg-white min-h-screen flex items-center justify-center py-12">
        <div className="text-center">
          <Loader size={40} className="animate-spin text-red-600 mx-auto mb-4" aria-label="Loading" />
          <p className="text-gray-600 font-medium">Loading property details...</p>
        </div>
      </main>
    );
  }

  if (!isAuthenticated) return null;

  const sectionClass =
    "bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8 border-l-4 border-l-red-600";
  const inputClass =
    "w-full px-4 py-3 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 transition font-medium";
  const labelClass = "block text-sm font-semibold text-gray-700 mb-2";

  return (
    <div className="min-h-screen bg-white py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">

        {/* HEADER */}
        <div className="mb-8 sm:mb-12 flex items-center gap-4">
          <Link
            href="/agent/properties"
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg hover:bg-gray-100 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
            aria-label="Go back to properties"
          >
            <ArrowLeft size={20} className="text-gray-600" />
          </Link>
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold text-black mb-2">Edit Property</h1>
            <p className="text-sm text-gray-600">Update your property details and media</p>
          </div>
        </div>

        {/* STATUS MESSAGES */}
        {submitStatus && (
          <div
            className={`mb-8 p-4 rounded-xl flex items-start gap-3 ${
              submitStatus.type === "success"
                ? "bg-green-50 border border-green-200"
                : "bg-red-50 border border-red-200"
            }`}
            role="alert"
            aria-live="polite"
            aria-atomic="true"
          >
            {submitStatus.type === "success" ? (
              <CheckCircle2 size={20} className="text-green-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle size={20} className="text-red-600 shrink-0 mt-0.5" />
            )}
            <p className={`font-medium ${submitStatus.type === "success" ? "text-green-800" : "text-red-800"}`}>
              {submitStatus.message}
            </p>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6" ref={formRef}>

          {/* ── BASIC INFORMATION ── */}
          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-black mb-6 flex items-center gap-3">
              <Home size={24} className="text-red-600 flex-shrink-0" />
              Basic Information
            </h2>

            {/* Listing Type — For Sale / For Rent */}
            <div className="mb-6">
              <label className={labelClass}>
                Listing Type <span className="text-red-600">*</span>
              </label>
              <div className="flex gap-4">
                {["For Sale", "For Rent"].map((type) => (
                  <label
                    key={type}
                    className={`flex items-center gap-2 px-5 py-3 rounded-xl border-2 cursor-pointer font-semibold transition ${
                      formData.listingType === type
                        ? "border-red-600 bg-red-50 text-red-700"
                        : "border-gray-300 text-gray-700 hover:border-gray-400"
                    }`}
                  >
                    <input
                      type="radio"
                      name="listingType"
                      value={type}
                      checked={formData.listingType === type}
                      onChange={handleInputChange}
                      className="w-4 h-4 accent-red-600"
                    />
                    {type}
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {/* Property Title */}
              <div>
                <label htmlFor="propertyTitle" className={labelClass}>
                  Property Title <span className="text-red-600">*</span>
                </label>
                <input
                  id="propertyTitle"
                  type="text"
                  name="propertyTitle"
                  value={formData.propertyTitle}
                  onChange={handleInputChange}
                  placeholder="e.g., Modern 4BR Colonial House in Clementi"
                  className={inputClass}
                  required
                  maxLength={200}
                />
              </div>

              {/* Price + PSF */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="price" className={labelClass}>
                    Price (SGD) <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="price"
                    type="text"
                    name="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    placeholder="e.g. 1,500,000"
                    className={inputClass}
                    required
                    inputMode="numeric"
                  />
                </div>
                <div>
                  <label htmlFor="psf" className={labelClass}>
                    PSF ($) <span className="text-gray-400 font-normal text-xs">(auto-calculated)</span>
                  </label>
                  <input
                    id="psf"
                    type="text"
                    name="psf"
                    value={formData.psf}
                    readOnly
                    placeholder="Auto-calculated from Price ÷ Land Size"
                    className={`${inputClass} bg-gray-50 cursor-not-allowed text-gray-500`}
                    tabIndex={-1}
                  />
                </div>
              </div>

              {/* Bedrooms + Bathrooms */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Bedrooms</label>
                  <CustomDropdown
                    label="Select bedrooms"
                    options={bedroomOpts as unknown as string[]}
                    value={formData.bedrooms}
                    onChange={handleInputChange}
                    name="bedrooms"
                  />
                </div>
                <div>
                  <label className={labelClass}>Bathrooms</label>
                  <CustomDropdown
                    label="Select bathrooms"
                    options={bathroomOpts as unknown as string[]}
                    value={formData.bathrooms}
                    onChange={handleInputChange}
                    name="bathrooms"
                  />
                </div>
              </div>

              {/* Land Size + Built Up */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="landSize" className={labelClass}>Land Size (sqft)</label>
                  <input
                    id="landSize"
                    type="text"
                    name="landSize"
                    value={formData.landSize}
                    onChange={handleInputChange}
                    placeholder="e.g. 3,500"
                    className={inputClass}
                    inputMode="numeric"
                  />
                </div>
                <div>
                  <label htmlFor="builtUp" className={labelClass}>Built Up (sqft)</label>
                  <input
                    id="builtUp"
                    type="text"
                    name="builtUp"
                    value={formData.builtUp}
                    onChange={handleInputChange}
                    placeholder="e.g. 2,800"
                    className={inputClass}
                    inputMode="numeric"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* ── PROPERTY DETAILS ── */}
          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-black mb-6">Property Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Property Type */}
              <div>
                <label className={labelClass}>
                  Property Type <span className="text-red-600">*</span>
                </label>
                <CustomDropdown
                  label="Select property type"
                  options={propertyTypes}
                  value={formData.propertyType}
                  onChange={handleInputChange}
                  name="propertyType"
                  required
                />
              </div>

              {/* ── FIX: Number of Storeys — landed only, properly closed ── */}
              {landedSelected && (
                <div>
                  <label htmlFor="numberOfStoreys" className={labelClass}>Number of Storeys</label>
                  <input
                    id="numberOfStoreys"
                    type="number"
                    name="numberOfStoreys"
                    value={formData.numberOfStoreys}
                    onChange={handleInputChange}
                    placeholder="e.g. 2.5"
                    min={1}
                    max={10}
                    step="any"
                    className={inputClass}
                  />
                </div>
              )}

              {/* Tenure */}
              <div>
                <label className={labelClass}>
                  Tenure <span className="text-red-600">*</span>
                </label>
                <CustomDropdown
                  label="Select tenure"
                  options={tenures as unknown as string[]}
                  value={formData.tenure}
                  onChange={handleInputChange}
                  name="tenure"
                  required
                />
              </div>

              {/* Condition */}
              <div>
                <label className={labelClass}>
                  Condition <span className="text-red-600">*</span>
                </label>
                <CustomDropdown
                  label="Select condition"
                  options={conditions as unknown as string[]}
                  value={formData.condition}
                  onChange={handleInputChange}
                  name="condition"
                  required
                />
              </div>

              {/* Facing */}
              <div>
                <label className={labelClass}>
                  Facing <span className="text-red-600">*</span>
                </label>
                <CustomDropdown
                  label="Select facing"
                  options={facings as unknown as string[]}
                  value={formData.facing}
                  onChange={handleInputChange}
                  name="facing"
                  required
                />
              </div>

              {/* Plot Shape — landed only */}
              {landedSelected && (
                <div>
                  <label className={labelClass}>Plot Shape</label>
                  <CustomDropdown
                    label="Select plot shape"
                    options={plotShapes as unknown as string[]}
                    value={formData.plotShape}
                    onChange={handleInputChange}
                    name="plotShape"
                  />
                </div>
              )}

              {/* Number of Parking Lots — landed only */}
              {landedSelected && (
                <div>
                  <label htmlFor="numberOfParkingLots" className={labelClass}>Number of Parking Lots</label>
                  <input
                    id="numberOfParkingLots"
                    type="number"
                    name="numberOfParkingLots"
                    value={formData.numberOfParkingLots}
                    onChange={handleInputChange}
                    placeholder="e.g. 2"
                    min={0}
                    className={inputClass}
                  />
                </div>
              )}

              {/* Land Elevation — landed only */}
              {landedSelected && (
                <div>
                  <label className={labelClass}>Land Elevation</label>
                  <CustomDropdown
                    label="Select land elevation"
                    options={elevations as unknown as string[]}
                    value={formData.landElevation}
                    onChange={handleInputChange}
                    name="landElevation"
                  />
                </div>
              )}
            </div>
          </section>

          {/* ── ADDRESS ── */}
          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-black mb-6 flex items-center gap-3">
              <MapPin size={24} className="text-red-600 flex-shrink-0" />
              Address
            </h2>

            <div className="space-y-4">
              {/* District */}
              <div>
                <label className={labelClass}>
                  District <span className="text-red-600">*</span>
                </label>
                <CustomDropdown
                  label="Select district"
                  options={districts as unknown as string[]}
                  value={formData.district}
                  onChange={handleInputChange}
                  name="district"
                  required
                />
              </div>

              {/* Postal Code + Location / Area */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="postalCode" className={labelClass}>Postal Code</label>
                  <input
                    id="postalCode"
                    type="text"
                    name="postalCode"
                    value={formData.postalCode}
                    onChange={handleInputChange}
                    placeholder="e.g. 123456"
                    className={inputClass}
                    maxLength={6}
                  />
                </div>
                <div>
                  <label htmlFor="location" className={labelClass}>Location / Area</label>
                  <input
                    id="location"
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleInputChange}
                    placeholder="e.g., Clementi, Compassvale"
                    className={inputClass}
                    maxLength={100}
                  />
                </div>
              </div>

              {/* Landed address fields */}
              {landedSelected && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="houseNumber" className={labelClass}>
                      House Number <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="houseNumber"
                      type="text"
                      name="houseNumber"
                      value={formData.houseNumber}
                      onChange={handleInputChange}
                      placeholder="e.g., 123A"
                      className={inputClass}
                      maxLength={50}
                    />
                  </div>
                  <div>
                    <label htmlFor="streetName" className={labelClass}>
                      Street Name <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="streetName"
                      type="text"
                      name="streetName"
                      value={formData.streetName}
                      onChange={handleInputChange}
                      placeholder="e.g., Clementi Avenue 3"
                      className={inputClass}
                      maxLength={100}
                    />
                  </div>
                </div>
              )}

              {/* Condo / HDB address fields */}
              {condoOrHDBSelected && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="blkStreetName" className={labelClass}>Blk and Street Name</label>
                    <input
                      id="blkStreetName"
                      type="text"
                      name="blkStreetName"
                      value={formData.blkStreetName}
                      onChange={handleInputChange}
                      placeholder="e.g., Blk 123 Tampines Ave 1"
                      className={inputClass}
                      maxLength={150}
                    />
                  </div>
                  <div>
                    <label htmlFor="unitNumber" className={labelClass}>Unit Number</label>
                    <input
                      id="unitNumber"
                      type="text"
                      name="unitNumber"
                      value={formData.unitNumber}
                      onChange={handleInputChange}
                      placeholder="e.g., #05-23"
                      className={inputClass}
                      maxLength={20}
                    />
                  </div>
                </div>
              )}

              {/* Nearest MRT */}
              <div>
                <label className={labelClass}>Nearest MRT</label>
                <CustomDropdown
                  label="Select MRT station"
                  options={mrtStations as unknown as string[]}
                  value={formData.nearMrt}
                  onChange={handleInputChange}
                  name="nearMrt"
                  hasSearch={true}
                />
              </div>
            </div>
          </section>

          {/* ── AMENITIES ── */}
          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-black mb-6">Amenities</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {(amenitiesOptions as readonly string[]).map((amenity) => (
                <label
                  key={amenity}
                  className={`flex items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition ${
                    formData.amenities.includes(amenity)
                      ? "border-red-600 bg-red-50"
                      : "border-gray-200 bg-white hover:border-gray-300"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={formData.amenities.includes(amenity)}
                    onChange={() => toggleAmenity(amenity)}
                    className="w-5 h-5 cursor-pointer accent-red-600"
                  />
                  <span className="text-gray-900 font-medium">{amenity}</span>
                </label>
              ))}
            </div>
          </section>

          {/* ── ADDITIONAL OPTIONS (Co-broke) ── */}
          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-black mb-6">Additional Options</h2>

            <div className="p-4 rounded-xl border-2 border-gray-200 hover:border-gray-300 transition">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  name="openToCobroke"
                  checked={formData.openToCobroke}
                  onChange={handleInputChange}
                  className="w-5 h-5 cursor-pointer accent-red-600 mt-0.5"
                />
                <div>
                  <span className="text-gray-900 font-semibold block">Open to Co-Brokerage</span>
                  <p className="text-sm text-gray-600 mt-1">
                    Checking this allows other agents to show this property to their buyers without any agent details (only property details).
                  </p>
                </div>
              </label>

              {formData.openToCobroke && (
                <div className="mt-4 ml-8">
                  <p className="text-sm font-semibold text-gray-700 mb-3">Co-broke Percentage:</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="cobrokeToListerPct" className="block text-xs font-semibold text-gray-600 mb-1">
                        To Lister
                      </label>
                      <input
                        id="cobrokeToListerPct"
                        type="text"
                        name="cobrokeToListerPct"
                        value={formData.cobrokeToListerPct}
                        onChange={handleInputChange}
                        placeholder="e.g. 50%"
                        className={inputClass}
                        maxLength={10}
                      />
                    </div>
                    <div>
                      <label htmlFor="cobrokeToCobrokePct" className="block text-xs font-semibold text-gray-600 mb-1">
                        To Co-broke
                      </label>
                      <input
                        id="cobrokeToCobrokePct"
                        type="text"
                        name="cobrokeToCobrokePct"
                        value={formData.cobrokeToCobrokePct}
                        onChange={handleInputChange}
                        placeholder="e.g. 50%"
                        className={inputClass}
                        maxLength={10}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* ── DESCRIPTION ── */}
          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-black mb-6">Description</h2>

            <div className="space-y-4">
              <div>
                <label htmlFor="description" className={labelClass}>Property Description</label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Add additional details about the property, renovations, or special features..."
                  rows={5}
                  className={`${inputClass} resize-none`}
                  maxLength={2000}
                />
                <p className="text-xs text-gray-500 mt-1">
                  {formData.description.length}/2000 characters
                </p>
              </div>

              <div>
                <label htmlFor="thingsToNote" className={labelClass}>Things to Take Note Of</label>
                <textarea
                  id="thingsToNote"
                  name="thingsToNote"
                  value={formData.thingsToNote}
                  onChange={handleInputChange}
                  placeholder="e.g. Facing a power station, kitchen on level 2"
                  rows={3}
                  className={`${inputClass} resize-none`}
                  maxLength={1000}
                />
                <p className="text-xs text-gray-500 mt-1">
                  {formData.thingsToNote.length}/1000 characters
                </p>
              </div>
            </div>
          </section>

          {/* ── PROPERTY IMAGES & VIDEOS ── */}
          <section className={sectionClass}>
            <h2 className="text-xl font-bold text-black mb-2 flex items-center gap-3">
              <ImagePlus size={24} className="text-red-600 flex-shrink-0" />
              Property Images &amp; Videos
            </h2>
            <p className="text-sm text-gray-500 mb-6">
              Upload high-res photos (JPEG, PNG, WebP — max 20MB each) or videos (MP4, MOV, WebM — max 100MB each).
              Up to {MAX_MEDIA_FILES} files total. Images are automatically compressed for fast loading.
            </p>

            <label className="block cursor-pointer">
              <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 sm:p-12 text-center hover:border-red-600 hover:bg-red-50 transition">
                <Upload className="mx-auto mb-3 text-gray-400" size={32} aria-hidden="true" />
                <p className="text-gray-900 font-semibold">Click to upload images or videos</p>
                <p className="text-gray-500 text-sm mt-2">
                  Supported formats: JPEG, PNG, WebP, MP4, MOV, WebM
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
                onChange={handleMediaUpload}
                disabled={isUploadingMedia}
                className="hidden"
                aria-label="Upload property images and videos"
              />
            </label>

            {isUploadingMedia && (
              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-xl text-center">
                <Loader size={20} className="animate-spin inline-block text-blue-600 mr-2" />
                <span className="text-blue-800 font-medium">Uploading and compressing media...</span>
              </div>
            )}

            {(existingMedia.length > 0 || uploadedMedia.length > 0) && (
              <div className="mt-6">
                <p className="text-gray-900 font-semibold mb-1">
                  Media ({existingMedia.length + uploadedMedia.length}/{MAX_MEDIA_FILES})
                </p>
                <p className="text-xs text-gray-500 mb-4">Drag to reorder — the first image will be the cover photo.</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {existingMedia.map((media, index) => (
                    <div
                      key={media.id}
                      className="relative rounded-xl overflow-hidden shadow-sm group border border-gray-200 bg-gray-100 cursor-grab active:cursor-grabbing"
                      draggable
                      onDragStart={(e) => { e.dataTransfer.setData("text/plain", `existing-${index}`); }}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const from = e.dataTransfer.getData("text/plain");
                        const [fromType, fromIdx] = from.split("-");
                        const toIndex = index;
                        if (fromType === "existing") {
                          const fi = parseInt(fromIdx, 10);
                          if (fi === toIndex) return;
                          setExistingMedia(prev => {
                            const next = [...prev];
                            const [moved] = next.splice(fi, 1);
                            next.splice(toIndex, 0, moved);
                            return next;
                          });
                        }
                      }}
                    >
                      {index === 0 && existingMedia.length > 0 && (
                        <span className="absolute top-1 left-1 bg-red-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded z-10">Cover</span>
                      )}
                      {media.isVideo ? (
                        <div className="w-full h-32 flex flex-col items-center justify-center bg-gray-800 gap-1">
                          <Video size={28} className="text-white" />
                          <span className="text-white text-xs px-2 text-center truncate w-full">{media.name}</span>
                        </div>
                      ) : (
                        <img
                          src={media.src}
                          alt={media.name}
                          className="w-full h-32 object-cover"
                          loading="lazy"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => removeMedia(media.id)}
                        className="absolute top-2 right-2 bg-red-600 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition shadow-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                        aria-label={`Remove: ${media.name}`}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}

                  {uploadedMedia.map((media, index) => (
                    <div
                      key={media.id}
                      className="relative rounded-xl overflow-hidden shadow-sm group border border-gray-200 bg-gray-100 cursor-grab active:cursor-grabbing"
                      draggable
                      onDragStart={(e) => { e.dataTransfer.setData("text/plain", `new-${index}`); }}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const from = e.dataTransfer.getData("text/plain");
                        const [fromType, fromIdx] = from.split("-");
                        const fi = parseInt(fromIdx, 10);
                        if (fromType === "new") {
                          if (fi === index) return;
                          setUploadedMedia(prev => {
                            const next = [...prev];
                            const [moved] = next.splice(fi, 1);
                            next.splice(index, 0, moved);
                            return next;
                          });
                        }
                      }}
                    >
                      {existingMedia.length === 0 && index === 0 && (
                        <span className="absolute top-1 left-1 bg-red-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded z-10">Cover</span>
                      )}
                      {media.isVideo ? (
                        <div className="w-full h-32 flex flex-col items-center justify-center bg-gray-800 gap-1">
                          <Video size={28} className="text-white" />
                          <span className="text-white text-xs px-2 text-center truncate w-full">{media.name}</span>
                        </div>
                      ) : (
                        <img
                          src={media.src}
                          alt={media.name}
                          className="w-full h-32 object-cover"
                          loading="lazy"
                        />
                      )}
                      <div className="absolute top-2 left-2 bg-green-600 text-white text-xs font-semibold px-2 py-1 rounded-full">
                        New
                      </div>
                      <button
                        type="button"
                        onClick={() => removeMedia(media.id)}
                        className="absolute top-2 right-2 bg-red-600 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition shadow-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                        aria-label={`Remove: ${media.name}`}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* ── DANGER ZONE ── */}
          <section className="bg-white rounded-xl shadow-sm border border-red-200 p-6 sm:p-8 border-l-4 border-l-red-600">
            <h2 className="text-xl font-bold text-red-600 mb-4">Danger Zone</h2>
            <p className="text-sm text-gray-600 mb-6">
              Permanently delete this property and all associated data. This action cannot be undone.
            </p>
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="flex items-center gap-2 px-6 py-3 border-2 border-red-300 text-red-600 rounded-lg hover:bg-red-50 font-semibold transition"
            >
              <Trash2 size={18} />
              Delete Property
            </button>
          </section>

          {/* ── SUBMIT BUTTONS ── */}
          <div className="flex flex-col sm:flex-row gap-4">
            <button
              type="submit"
              disabled={isSaving || isUploadingMedia}
              className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-3 sm:py-4 rounded-xl font-bold text-lg transition shadow-sm flex items-center justify-center gap-2"
              style={{ backgroundColor: isSaving || isUploadingMedia ? undefined : "#E60023" }}
            >
              {isSaving ? (
                <>
                  <Loader size={20} className="animate-spin" aria-hidden="true" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Changes</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => router.back()}
              className="sm:px-8 px-4 bg-gray-200 hover:bg-gray-300 text-gray-900 py-3 sm:py-4 rounded-xl font-bold text-lg transition"
              aria-label="Cancel and go back"
            >
              Cancel
            </button>
          </div>

        </form>

        {/* DELETE CONFIRMATION MODAL */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-6">
              <div>
                <h3 className="text-xl font-bold text-red-600 mb-2">Delete Property?</h3>
                <p className="text-gray-600">
                  This action is permanent and cannot be undone. The property listing will be permanently
                  deleted from your account.
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={isDeleting}
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  style={{ backgroundColor: isDeleting ? undefined : "#E60023" }}
                >
                  {isDeleting ? (
                    <>
                      <Loader size={18} className="animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 size={18} />
                      Delete
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}