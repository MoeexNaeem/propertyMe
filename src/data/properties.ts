import {
  BedDouble,
  Ruler,
  Car,
  Forklift,
  Waves,
  Home,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

// ============ TYPES ============

interface Agent {
  readonly name: string;
  readonly role: string;
  readonly rating: number;
  readonly phone: string;
  readonly email: string;
  readonly avatar: string;
}

interface Feature {
  readonly label: string;
  readonly value: string;
  readonly icon: LucideIcon;
  readonly bg: string;
  readonly color: string;
}

interface Location {
  readonly mrt: string;
  readonly walk: string;
  readonly mapEmbed: string;
}

interface PropertySummary {
  readonly beds: number;
  readonly baths: number;
  readonly size: number;
  readonly parking: number;
}

interface PropertyDetails {
  readonly district: string;
  readonly location: string;
  readonly tenure: string;
  readonly facing: string;
  readonly condition: string;
}

interface PropertyMeta {
  readonly listedDate: string;
}

export interface Property {
  readonly id: number;
  readonly slug: string;
  readonly title: string;
  readonly price: number;
  readonly status: string;
  readonly tag?: string;
  readonly gallery: ReadonlyArray<string>;
  readonly summary: PropertySummary;
  readonly details: PropertyDetails;
  readonly features: ReadonlyArray<Feature>;
  readonly agent: Agent;
  readonly location: Location;
  readonly meta: PropertyMeta;
}

// ============ UTILITIES ============

/**
 * Create URL-friendly slug from property title and ID
 * @param title - Property title
 * @param id - Property ID
 * @returns URL-friendly slug
 */
const createSlug = (title: string, id: number): string =>
  title.toLowerCase().replace(/\s+/g, "-") + "-" + id;

// ============ DEFAULT DATA ============

const defaultAgent: Readonly<Agent> = {
  name: "Michael Chen",
  role: "Senior Property Agent",
  rating: 4.9,
  phone: "+65 9123 4567",
  email: "michael.chen@sglanded.sg",
  avatar: "https://randomuser.me/api/portraits/men/32.jpg",
};

const defaultFeatures: ReadonlyArray<Feature> = [
  {
    label: "4 Bedrooms",
    value: "Master ensuite",
    icon: BedDouble,
    bg: "bg-red-50",
    color: "text-red-500",
  },
  {
    label: "Land Size",
    value: "4,200 sqft",
    icon: Ruler,
    bg: "bg-blue-50",
    color: "text-blue-500",
  },
  {
    label: "Parking",
    value: "2 Covered lots",
    icon: Car,
    bg: "bg-green-50",
    color: "text-green-500",
  },
  {
    label: "Lift",
    value: "Private elevator",
    icon: Forklift,
    bg: "bg-purple-50",
    color: "text-purple-500",
  },
  {
    label: "Pool",
    value: "Infinity pool",
    icon: Waves,
    bg: "bg-cyan-50",
    color: "text-cyan-500",
  },
  {
    label: "Granny Room",
    value: "Separate unit",
    icon: Home,
    bg: "bg-orange-50",
    color: "text-orange-500",
  },
];

const defaultLocation: Readonly<Location> = {
  mrt: "Orchard MRT",
  walk: "5 min walk",
  mapEmbed:
    "https://www.google.com/maps?q=Orchard%20MRT%2C%20Singapore&output=embed",
};

// ============ PROPERTIES DATA ============

export const properties: ReadonlyArray<Property> = [
  {
    id: 1,
    slug: createSlug("Modern Bungalow", 1),
    title: "Modern Bungalow",
    price: 8500000,
    status: "Available",
    tag: "HOT BUY",

    gallery: [
      "https://images.unsplash.com/photo-1600585154526-990dced4db0d",
      "https://images.unsplash.com/photo-1600585152915-d208bec867a1",
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c",
    ],

    summary: { beds: 6, baths: 5, size: 5200, parking: 3 },

    details: {
      district: "District 10",
      location: "Bukit Timah",
      tenure: "Freehold",
      facing: "North-East",
      condition: "Excellent",
    },

    features: defaultFeatures,
    agent: defaultAgent,
    location: defaultLocation,

    meta: {
      listedDate: "Dec 15, 2024",
    },
  },

  {
    id: 2,
    slug: createSlug("Semi-Detached House", 2),
    title: "Semi-Detached House",
    price: 6200000,
    status: "Available",
    tag: "NEW",

    gallery: [
      "https://images.unsplash.com/photo-1600585152915-d208bec867a1",
      "https://images.unsplash.com/photo-1600585154084-4e5fe7c39198",
    ],

    summary: { beds: 5, baths: 4, size: 4100, parking: 2 },

    details: {
      district: "District 9",
      location: "Orchard",
      tenure: "Freehold",
      facing: "South",
      condition: "Very Good",
    },

    features: defaultFeatures,
    agent: defaultAgent,
    location: defaultLocation,

    meta: {
      listedDate: "Jan 2, 2025",
    },
  },

  {
    id: 3,
    slug: createSlug("Corner Terrace", 3),
    title: "Corner Terrace",
    price: 4800000,
    status: "Available",

    gallery: [
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c",
    ],

    summary: { beds: 5, baths: 4, size: 3800, parking: 2 },

    details: {
      district: "District 11",
      location: "Newton",
      tenure: "Freehold",
      facing: "East",
      condition: "Good",
    },

    features: defaultFeatures,
    agent: defaultAgent,
    location: defaultLocation,

    meta: {
      listedDate: "Nov 28, 2024",
    },
  },
];
