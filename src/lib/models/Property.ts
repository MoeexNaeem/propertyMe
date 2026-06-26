import mongoose, { Document, Schema, Model } from "mongoose";
import { ALL_MRT_STATIONS } from "@/lib/mrtStations";

// ============ ENUMS ============

export enum PropertyType {
  CONDOMINIUM = "Condominium",
  APARTMENT = "Apartment",
  WALK_UP = "Walk-up",
  CLUSTER_HOUSE = "Cluster House",
  EXECUTIVE_CONDOMINIUM = "Executive Condominium",
  TERRACED_HOUSE = "Terraced House",
  DETACHED_HOUSE = "Detached House",
  SEMI_DETACHED_HOUSE = "Semi-Detached House",
  CORNER_TERRACE = "Corner Terrace",
  BUNGALOW_HOUSE = "Bungalow House",
  GOOD_CLASS_BUNGALOW = "Good Class Bungalow",
  SHOPHOUSE = "Shophouse",
  LAND_ONLY = "Land Only",
  TOWN_HOUSE = "Town House",
  CONSERVATION_HOUSE = "Conservation House",
  ONE_ROOM_STUDIO = "1-Room / Studio",
  TWO_A = "2A",
  TWO_I_IMPROVED = "2I (Improved)",
  TWO_S_STANDARD = "2S (Standard)",
  TWO_ROOM_FLEXI = "2-Room Flexi",
  THREE_A = "3A",
  THREE_NG = "3NG (New Generation)",
  THREE_A_MODIFIED = "3A (Modified)",
  THREE_NG_MODIFIED = "3NG (Modified)",
  THREE_I_IMPROVED = "3I (Improved)",
  THREE_I_MODIFIED = "3I (Modified)",
  THREE_S_SIMPLIFIED = "3S (Simplified)",
  THREE_STD_STANDARD = "3STD (Standard)",
  THREE_PA = "3PA (3 Room Premium Apartment)",
  FOUR_A = "4A",
  FOUR_NG = "4NG (New Generation)",
  FOUR_PA = "4PA (4 Room Premium Apartment)",
  FOUR_I_IMPROVED = "4I (Improved)",
  FOUR_S_SIMPLIFIED = "4S (Simplified)",
  FOUR_STD_STANDARD = "4STD (Standard)",
  FIVE_A = "5A",
  FIVE_I = "5I",
  FIVE_PA = "5PA (5 Room Premium Apartment)",
  FIVE_S = "5S",
  JUMBO = "Jumbo",
  EA_EXEC_APARTMENT = "EA (Exec Apartment)",
  EM_EXEC_MAISONETTE = "EM (Exec Maisonette)",
  MG_MULTI_GENERATION = "MG (Multi-Generation)",
  TERRACE = "Terrace",
}

export enum PropertyCondition {
  BRAND_NEW = "Brand New",
  RENOVATED = "Renovated",
  ORIGINAL = "Original",
}

export enum PropertyTenure {
  FREEHOLD = "Freehold",
  LEASEHOLD_9999_YEAR = "9999-year Leasehold",
  LEASEHOLD_999_YEAR = "999-year Leasehold",
  LEASEHOLD_110_YEAR = "110-year Leasehold",
  LEASEHOLD_103_YEAR = "103-year Leasehold",
  LEASEHOLD_99_YEAR = "99-year Leasehold",
  UNKNOWN_TENURE = "Unknown Tenure",
}

export enum PropertyFacing {
  NORTH = "North",
  NORTH_EAST = "North East",
  NORTH_WEST = "North West",
  SOUTH = "South",
  SOUTH_EAST = "South East",
  SOUTH_WEST = "South West",
  EAST = "East",
  WEST = "West",
}

export enum PropertyAmenity {
  LIFT = "Lift",
  POOL = "Pool",
  GRANNY_ROOM = "Granny Room",
}

export enum PropertyStatus {
  PENDING = "pending",
  APPROVED = "approved",
  REJECTED = "rejected",
}

export enum PropertyListingType {
  FOR_SALE = "For Sale",
  FOR_RENT = "For Rent",
}

// MRT and LRT stations (canonical list in mrtStations.ts)
export const MRT_AND_LRT_STATIONS = ALL_MRT_STATIONS;

export enum PropertyDistrict {
  D01 = "D01 Boat Quay / Raffles Place / Marina",
  D02 = "D02 Chinatown / Tanjong Pagar",
  D03 = "D03 Alexandra / Commonwealth",
  D04 = "D04 Harbourfront / Telok Blangah",
  D05 = "D05 Buona Vista / West Coast / Clementi New Town",
  D06 = "D06 City Hall / Clarke Quay",
  D07 = "D07 Beach Road / Bugis / Rochor",
  D08 = "D08 Farrer Park / Serangoon Rd",
  D09 = "D09 Orchard / River Valley",
  D10 = "D10 Tanglin / Holland / Bukit Timah",
  D11 = "D11 Newton / Novena",
  D12 = "D12 Balestier / Toa Payoh",
  D13 = "D13 Macpherson / Potong Pasir",
  D14 = "D14 Eunos / Geylang / Paya Lebar",
  D15 = "D15 East Coast / Marine Parade",
  D16 = "D16 Bedok / Upper East Coast",
  D17 = "D17 Changi Airport / Changi Village",
  D18 = "D18 Pasir Ris / Tampines",
  D19 = "D19 Hougang / Punggol / Sengkang",
  D20 = "D20 Ang Mo Kio / Bishan / Thomson",
  D21 = "D21 Clementi Park / Upper Bukit Timah",
  D22 = "D22 Boon Lay / Jurong / Tuas",
  D23 = "D23 Dairy Farm / Bukit Panjang / Choa Chu Kang",
  D24 = "D24 Lim Chu Kang / Tengah",
  D25 = "D25 Admiralty / Woodlands",
  D26 = "D26 Mandai / Upper Thomson",
  D27 = "D27 Sembawang / Yishun",
  D28 = "D28 Seletar / Yio Chu Kang",
}

// ============ INTERFACES ============

export type LocationIntelStatus = "ok" | "skipped" | "failed";

export interface IPropertyGeo {
  lat: number;
  lng: number;
  source: string;
  geocodedAt: Date;
}

export interface ISchoolPOI {
  name: string;
  distanceM: number;
  type?: string;
}

export interface IMallPOI {
  name: string;
  distanceM: number;
}

export interface IHawkerPOI {
  name: string;
  distanceM: number;
}

export interface IProperty {
  propertyTitle: string;
  price: number;
  bedrooms?: number;
  bathrooms?: number;
  landSize?: number;
  propertyType?: PropertyType | string;
  condition?: PropertyCondition;
  tenure?: PropertyTenure;
  facing?: PropertyFacing;
  nearMrt?: string;
  district?: PropertyDistrict | string;
  location?: string;
  houseNumber?: string;
  streetName?: string;
  /** Optional SG 6-digit postal; improves OneMap geocoding */
  postalCode?: string;
  unitNumber?: string;
  amenities?: PropertyAmenity[];
  images?: string[];
  openToCobroke?: boolean;
  cobrokeHideListingAgent?: boolean;
  agentId: mongoose.Schema.Types.ObjectId;
  status?: PropertyStatus;
  listingType?: PropertyListingType | string;
  description?: string;
  /** From OneMap search / agent input */
  geo?: IPropertyGeo;
  walkingMinutesToNearestMrt?: number;
  walkingDistanceToNearestMrtM?: number;
  nearestMrtStationId?: string;
  nearestMrtStationLabel?: string;
  locationIntelStatus?: LocationIntelStatus;
  locationIntelError?: string;
  locationIntelComputedAt?: Date;
  landedZoningType?: string;
  landedZoningPlanningArea?: string;
  landedZoningSource?: string;
  landedZoningComputedAt?: Date;
  schoolsWithin1km?: ISchoolPOI[];
  schoolsWithin2km?: ISchoolPOI[];
  schoolsComputedAt?: Date;
  nearbyMalls?: IMallPOI[];
  mallsComputedAt?: Date;
  nearbyHawkerCentres?: IHawkerPOI[];
  hawkerCentresComputedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
  /** Aggregate counters (incremented server-side only) */
  viewCount?: number;
  whatsappClickCount?: number;
  phoneClickCount?: number;
  emailClickCount?: number;
  contactFormCount?: number;

  /** Set when this document was created via “Duplicate listing” */
  duplicatedFrom?: mongoose.Schema.Types.ObjectId;
  duplicatedBy?: mongoose.Schema.Types.ObjectId;
  duplicatedAt?: Date;

  /** Set when this document was created via Excel import */
  excelImportedBy?: mongoose.Schema.Types.ObjectId;
  excelImportedAt?: Date;
}

export interface IPropertyDocument extends IProperty, Document {}

// ============ SCHEMA ============

const PropertySchema = new Schema<IPropertyDocument>(
  {
    // Basic Info
    propertyTitle: {
      type: String,
      required: true,
      trim: true,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    // Property Details
    bedrooms: {
      type: Number,
      min: 0,
    },

    bathrooms: {
      type: Number,
      min: 0,
    },

    landSize: {
      type: Number, // store as numeric (e.g., sqft or sqm)
    },

    propertyType: {
      type: String,
      enum: Object.values(PropertyType),
    },

    condition: {
      type: String,
      enum: Object.values(PropertyCondition),
    },

    tenure: {
      type: String,
      enum: Object.values(PropertyTenure),
    },

    facing: {
      type: String,
      enum: Object.values(PropertyFacing),
    },

    nearMrt: {
      type: String,
      enum: [...ALL_MRT_STATIONS],
    },

    // Address
    district: {
      type: String,
      enum: Object.values(PropertyDistrict),
    },

    location: String, // area or locality
    houseNumber: String,
    streetName: String,
    postalCode: {
      type: String,
      trim: true,
    },
    unitNumber: {
      type: String,
      trim: true,
    },

    geo: {
      lat: { type: Number },
      lng: { type: Number },
      source: { type: String },
      geocodedAt: { type: Date },
    },

    walkingMinutesToNearestMrt: { type: Number, min: 0 },
    walkingDistanceToNearestMrtM: { type: Number, min: 0 },
    nearestMrtStationId: { type: String, trim: true },
    nearestMrtStationLabel: { type: String, trim: true },
    locationIntelStatus: {
      type: String,
      enum: ["ok", "skipped", "failed"],
    },
    locationIntelError: { type: String, trim: true },
    locationIntelComputedAt: { type: Date },
    landedZoningType: { type: String, trim: true },
    landedZoningPlanningArea: { type: String, trim: true },
    landedZoningSource: { type: String, trim: true },
    landedZoningComputedAt: { type: Date },
    schoolsWithin1km: [
      {
        name: { type: String, required: true, trim: true },
        distanceM: { type: Number, required: true, min: 0 },
        type: { type: String, trim: true },
      },
    ],
    schoolsWithin2km: [
      {
        name: { type: String, required: true, trim: true },
        distanceM: { type: Number, required: true, min: 0 },
        type: { type: String, trim: true },
      },
    ],
    schoolsComputedAt: { type: Date },
    nearbyMalls: [
      {
        name: { type: String, required: true, trim: true },
        distanceM: { type: Number, required: true, min: 0 },
      },
    ],
    mallsComputedAt: { type: Date },
    nearbyHawkerCentres: [
      {
        name: { type: String, required: true, trim: true },
        distanceM: { type: Number, required: true, min: 0 },
      },
    ],
    hawkerCentresComputedAt: { type: Date },

    // Amenities
    amenities: [
      {
        type: String,
        enum: Object.values(PropertyAmenity),
      },
    ],

    // Images
    images: [
      {
        type: String, // image URL
      },
    ],

    openToCobroke: {
      type: Boolean,
      default: false,
    },
    cobrokeHideListingAgent: {
      type: Boolean,
      default: true,
    },

    // Agent reference
    agentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Approval workflow
    status: {
      type: String,
      enum: Object.values(PropertyStatus),
      default: PropertyStatus.PENDING,
    },

    listingType: {
      type: String,
      enum: Object.values(PropertyListingType),
      default: PropertyListingType.FOR_SALE,
    },

    // Optional description
    description: {
      type: String,
      trim: true,
    },

    viewCount: { type: Number, default: 0, min: 0 },
    whatsappClickCount: { type: Number, default: 0, min: 0 },
    phoneClickCount: { type: Number, default: 0, min: 0 },
    emailClickCount: { type: Number, default: 0, min: 0 },
    contactFormCount: { type: Number, default: 0, min: 0 },

    duplicatedFrom: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Property",
    },
    duplicatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    duplicatedAt: { type: Date },
    excelImportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    excelImportedAt: { type: Date },
  },
  { timestamps: true }
);

// ============ INDEXES (Performance Optimization) ============
// Index on agentId for fast filtering by agent
PropertySchema.index({ agentId: 1 });
// Index on status for filtering approved/pending properties
PropertySchema.index({ status: 1 });
// Index on district for district-based filtering
PropertySchema.index({ district: 1 });
// Index on price for price range filtering
PropertySchema.index({ price: 1 });
// Index on createdAt for sorting (newest properties first)
PropertySchema.index({ createdAt: -1 });
// Compound index for sorting properties by agent and date
PropertySchema.index({ agentId: 1, createdAt: -1 });
// Index for near MRT searches
PropertySchema.index({ nearMrt: 1 });
// Index for property type filtering
PropertySchema.index({ propertyType: 1 });
// Compound index for common filter combinations
PropertySchema.index({ status: 1, district: 1 });

// ============ MODEL ============

export const Property: Model<IPropertyDocument> =
  mongoose.models.Property ||
  mongoose.model<IPropertyDocument>("Property", PropertySchema);

export default Property;
