"use client";

import { useState, useEffect, ReactNode } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Image from "next/image";
import { isVideoUrl } from "@/lib/media";
import {
  BedDouble,
  Bath,
  Ruler,
  Phone,
  Mail,
  MapPin,
  Map,
  Train,
  Calendar,
  ChevronLeft,
  ChevronRight,
  X,
  Images,
  Share2,
  GraduationCap,
  ChevronDown,
} from "lucide-react";

// ============ TYPES & INTERFACES ============

interface LocationPoi {
  name: string;
  distanceM: number;
  type?: string;
}

interface AgentData {
  id?: string;
  name?: string;
  role?: string;
  profileImage?: string;
  phone?: string;
  email?: string;
}

interface PropertyData {
  listingType?: string;
  propertyTitle: string;
  price: number;
  psf?: number;
  bedrooms?: number;
  bathrooms?: number;
  landSize?: number;
  builtUp?: number;
  district?: string;
  postalCode?: string;
  location?: string;
  nearMrt?: string;
  tenure?: string;
  condition?: string;
  facing?: string;
  propertyType?: string;
  numberOfStoreys?: number;
  plotShape?: string;
  numberOfParkingLots?: number;
  landElevation?: string;
  houseNumber?: string;
  streetName?: string;
  unitNumber?: string;
  blkStreetName?: string;
  amenities?: string[];
  images?: string[];
  description?: string;
  thingsToNote?: string;
  openToCobroke?: boolean;
  cobrokeToListerPct?: string;
  cobrokeToCobrokePct?: string;
  agentId?: AgentData;
  status?: string;
  createdAt?: string;
  schoolsWithin1km?: LocationPoi[];
  schoolsWithin2km?: LocationPoi[];
  nearbyMalls?: LocationPoi[];
  nearbyHawkerCentres?: LocationPoi[];
}

interface ApiResponse {
  property?: PropertyData;
  error?: string;
  success?: boolean;
  [key: string]: unknown;
}

interface PageParams {
  id: string;
}

interface PageProps {
  params?: PageParams;
}

// ============ FUNCTIONS ============

async function getProperty(
  id: string,
  shareToken?: string | null
): Promise<PropertyData | null> {
  try {
    const apiUrl = shareToken
      ? `/api/properties/${id}?t=${encodeURIComponent(shareToken)}`
      : `/api/properties/${id}`;
    const res = await fetch(apiUrl, {
      cache: "no-store",
      credentials: "include",
    });

    if (!res.ok) return null;

    const data = (await res.json()) as ApiResponse;
    return data.property ?? null;
  } catch (error: unknown) {
    console.error("Error fetching property:", error);
    return null;
  }
}

// ============ COMPONENT ============

export default function PropertyDetails(): ReactNode {
  const params = useParams() as unknown as PageParams;
  const searchParams = useSearchParams();
  const shareToken = searchParams.get("t");
  const [property, setProperty] = useState<PropertyData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [imageIndex, setImageIndex] = useState<number>(0);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [schools1To2kmOpen, setSchools1To2kmOpen] = useState<boolean>(false);

  useEffect((): void => {
    const loadProperty = async (): Promise<void> => {
      if (!params.id) return;
      const data = await getProperty(params.id, shareToken);
      setProperty(data);
      setLoading(false);
    };

    loadProperty();
  }, [params.id, shareToken]);

  if (loading) {
    return (
      <main className="bg-white min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center justify-center text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-2 border-gray-200 border-t-[#E4000A] mb-4"></div>
          <p className="text-gray-500 font-medium text-sm">Loading property...</p>
        </div>
      </main>
    );
  }

  if (!property) {
    return (
      <div className="p-10 text-center bg-white min-h-screen flex flex-col items-center justify-center">
        <h2 className="text-2xl font-bold text-gray-900">Property not found</h2>
        <p className="text-gray-500 mt-2 text-sm">
          The property you're looking for doesn't exist or has been removed.
        </p>
      </div>
    );
  }

  const {
    propertyTitle,
    price,
    psf,
    bedrooms,
    bathrooms,
    landSize,
    builtUp,
    district,
    location,
    nearMrt,
    tenure,
    condition,
    facing,
    propertyType,
    numberOfStoreys,
    plotShape,
    numberOfParkingLots,
    landElevation,
    amenities = [],
    images = [],
    description,
    thingsToNote,
    agentId,
    createdAt,
    schoolsWithin1km = [],
    schoolsWithin2km = [],
    nearbyMalls = [],
    nearbyHawkerCentres = [],
  } = property;

  const schools1To2km = schoolsWithin2km.filter(
    (school) => school.distanceM > 1000
  );

  // We check the images array for both photos and videos
  const galleryMedia: string[] =
    images.length > 0
      ? images
      : [
          "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&h=400",
        ];
  
  const currentMedia: string = galleryMedia[imageIndex];
  
  // Check if any of the media items are a video
  const hasVideo: boolean = galleryMedia.some(isVideoUrl);

  const nextImage = (): void =>
    setImageIndex((prev: number): number => (prev + 1) % galleryMedia.length);
  const prevImage = (): void =>
    setImageIndex((prev: number): number =>
      prev === 0 ? galleryMedia.length - 1 : prev - 1,
    );

  const handleContactAgent = (): void => {
    if (!agentId?.phone) return;
    const phone: string = agentId.phone.replace(/\D/g, "");
    const message: string = `Hi ${agentId.name}, I'm interested in applying for ${propertyTitle}: ${window.location.href}`;
    const url: string = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  };

  const handleShare = (): void => {
    if (navigator.share) {
      navigator.share({
        title: propertyTitle,
        text: `Check out this property: ${propertyTitle}`,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert("Link copied to clipboard!");
    }
  };

  const pricePerSqft: number | string =
    landSize && price ? Math.round(Number(price) / Number(landSize)) : "N/A";

  return (
    <main className="bg-white min-h-screen py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
          
          {/* LEFT COLUMN */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* GALLERY */}
            <div className="relative bg-gray-50 rounded-2xl overflow-hidden group border border-gray-100">
              <div className="relative w-full h-80 sm:h-[450px]">
                {isVideoUrl(currentMedia) ? (
                  <video
                    src={currentMedia}
                    controls
                    autoPlay
                    muted
                    loop
                    className="w-full h-full object-cover cursor-pointer"
                    onClick={(): void => setModalOpen(true)}
                  />
                ) : (
                  <Image
                    src={currentMedia}
                    alt={propertyTitle}
                    fill
                    className="object-cover cursor-pointer transition-opacity duration-300 hover:opacity-95"
                    onClick={(): void => setModalOpen(true)}
                    priority
                    onError={(e: any): void => {
                      e.currentTarget.src =
                        "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&h=400";
                    }}
                  />
                )}
              </div>

              {/* Navigation Arrows */}
              {galleryMedia.length > 1 && (
                <>
                  <button
                    onClick={prevImage}
                    className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white p-2 rounded-xl backdrop-blur-sm transition-all z-10 border border-gray-200"
                    aria-label="Previous image"
                  >
                    <ChevronLeft size={20} className="text-gray-900" />
                  </button>
                  <button
                    onClick={nextImage}
                    className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white p-2 rounded-xl backdrop-blur-sm transition-all z-10 border border-gray-200"
                    aria-label="Next image"
                  >
                    <ChevronRight size={20} className="text-gray-900" />
                  </button>
                </>
              )}

              {/* Image Counter */}
              <div className="absolute bottom-4 left-4 bg-gray-900/80 text-white text-xs font-medium px-3 py-1.5 rounded-lg backdrop-blur-sm">
                {imageIndex + 1} / {galleryMedia.length}
              </div>

              {/* View All Photos/Videos */}
              {galleryMedia.length > 1 && (
                <button
                  onClick={(): void => setModalOpen(true)}
                  className="absolute bottom-4 right-4 bg-white/90 hover:bg-white px-3 py-1.5 rounded-lg flex items-center gap-2 text-xs font-semibold text-gray-900 transition-all border border-gray-200 backdrop-blur-sm"
                >
                  <Images size={14} />
                  {hasVideo ? "Property Image & Videos" : "Property Images"}
                </button>
              )}
            </div>

            {/* PROPERTY INFO */}
            <div>
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                    {propertyTitle}
                  </h1>
                  <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-gray-500">
                    {location && (
                      <div className="flex items-center gap-1.5">
                        <MapPin size={16} className="text-[#E4000A]" />
                        <span>{location}</span>
                      </div>
                    )}
                    {nearMrt && (
                      <div className="flex items-center gap-1.5">
                        <Train size={16} className="text-[#E4000A]" />
                        <span>MRT: <span className="font-medium text-gray-900">{nearMrt}</span></span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="sm:text-right">
                  <p className="text-3xl font-bold text-[#E4000A]">
                    ${Number(price).toLocaleString()}
                  </p>
                  {psf && (
                    <p className="text-sm text-gray-500 mt-1">S${psf.toLocaleString()} psf</p>
                  )}
                </div>
              </div>

              {/* Sleek Inline Stats */}
              <div className="flex flex-wrap items-center gap-6 sm:gap-10 mt-8 py-6 border-y border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-[#E4000A]/5 rounded-xl">
                    <BedDouble className="text-[#E4000A]" size={20} />
                  </div>
                  <div>
                    <p className="text-lg font-bold text-gray-900 leading-none">{bedrooms ?? 0}</p>
                    <p className="text-xs text-gray-500 mt-1 uppercase tracking-wide font-semibold">Beds</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-[#E4000A]/5 rounded-xl">
                    <Bath className="text-[#E4000A]" size={20} />
                  </div>
                  <div>
                    <p className="text-lg font-bold text-gray-900 leading-none">{bathrooms ?? 0}</p>
                    <p className="text-xs text-gray-500 mt-1 uppercase tracking-wide font-semibold">Baths</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-[#E4000A]/5 rounded-xl">
                    <Ruler className="text-[#E4000A]" size={20} />
                  </div>
                  <div>
                    <p className="text-lg font-bold text-gray-900 leading-none">{landSize ?? 0}</p>
                    <p className="text-xs text-gray-500 mt-1 uppercase tracking-wide font-semibold">Sqft</p>
                  </div>
                </div>
                {builtUp && (
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-[#E4000A]/5 rounded-xl">
                      <Ruler className="text-[#E4000A]" size={20} />
                    </div>
                    <div>
                      <p className="text-lg font-bold text-gray-900 leading-none">{builtUp}</p>
                      <p className="text-xs text-gray-500 mt-1 uppercase tracking-wide font-semibold">Built Up</p>
                    </div>
                  </div>
                )}
              </div>

              {/* KEY DETAILS — now shown FIRST */}
            <div className="pt-8 border-t border-gray-100">
              <h2 className="text-lg font-bold text-gray-900 mb-6">
                Property Details
              </h2>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-y-6 gap-x-4 text-sm">
                <div>
                  <p className="text-gray-500 mb-1">Property Type</p>
                  <p className="font-semibold text-gray-900">{propertyType}</p>
                </div>
                <div>
                  <p className="text-gray-500 mb-1">Tenure</p>
                  <p className="font-semibold text-gray-900">{tenure ?? "-"}</p>
                </div>
                <div>
                  <p className="text-gray-500 mb-1">Condition</p>
                  <p className="font-semibold text-gray-900">{condition ?? "-"}</p>
                </div>
                <div>
                  <p className="text-gray-500 mb-1">Facing</p>
                  <p className="font-semibold text-gray-900">{facing ?? "-"}</p>
                </div>
                {numberOfStoreys && (
                  <div>
                    <p className="text-gray-500 mb-1">Storeys</p>
                    <p className="font-semibold text-gray-900">{numberOfStoreys}</p>
                  </div>
                )}
                {plotShape && (
                  <div>
                    <p className="text-gray-500 mb-1">Plot Shape</p>
                    <p className="font-semibold text-gray-900">{plotShape}</p>
                  </div>
                )}
                {numberOfParkingLots !== undefined && numberOfParkingLots !== null && (
                  <div>
                    <p className="text-gray-500 mb-1">Parking Lots</p>
                    <p className="font-semibold text-gray-900">{numberOfParkingLots}</p>
                  </div>
                )}
                {landElevation && (
                  <div>
                    <p className="text-gray-500 mb-1">Elevation</p>
                    <p className="font-semibold text-gray-900">{landElevation}</p>
                  </div>
                )}
              </div>

              {/* Amenities + nearby schools (OneMap / MOE) */}
              <div className="pt-6 border-t border-gray-200 space-y-5">
                {amenities.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-4">
                      Amenities
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {amenities.map((amenity: string, index: number) => (
                        <div
                          key={index}
                          className="flex items-center gap-2 p-3 bg-green-50 rounded-lg border border-green-100"
                        >
                          <div className="w-2 h-2 bg-green-600 rounded-full flex-shrink-0" />
                          <span className="text-sm text-gray-700 font-medium">
                            {amenity}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ── Nearby Schools ── */}
                {(schoolsWithin1km.length > 0 || schools1To2km.length > 0) ? (
                  <div>
                    {/* Section header */}
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-red-50">
                        <GraduationCap size={16} className="text-[#E4000A]" aria-hidden />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-gray-900 leading-tight">
                          Nearby Primary Schools
                        </h3>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {schoolsWithin1km.length + schools1To2km.length} school
                          {schoolsWithin1km.length + schools1To2km.length !== 1 ? "s" : ""} within 2 km
                        </p>
                      </div>
                    </div>

                    {/* Proximity groups */}
                    <div className="space-y-3">
                      {schoolsWithin1km.length > 0 && (
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                              Within 1 km
                            </span>
                          </div>
                          <div className="grid gap-2">
                            {schoolsWithin1km.map((school, idx) => (
                              <div
                                key={`s1-${school.name}-${idx}`}
                                className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-emerald-50/60 border border-emerald-100 hover:border-emerald-200 transition-colors"
                              >
                                <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-white border border-emerald-100 shrink-0">
                                  <GraduationCap size={13} className="text-emerald-600" aria-hidden />
                                </div>
                                <span className="flex-1 text-sm font-medium text-gray-800 leading-snug">
                                  {school.name}
                                </span>
                                <span className="shrink-0 text-xs font-semibold text-emerald-700 bg-white border border-emerald-100 px-2 py-0.5 rounded-full">
                                  {Math.round(school.distanceM)} m
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {schools1To2km.length > 0 && (
                        <div className="rounded-xl border border-blue-100 overflow-hidden">
                          <button
                            type="button"
                            onClick={() => setSchools1To2kmOpen((open) => !open)}
                            className="w-full flex items-center justify-between gap-3 px-3 py-2.5 bg-blue-50/80 hover:bg-blue-50 transition-colors text-left"
                            aria-expanded={schools1To2kmOpen}
                          >
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 inline-block shrink-0" />
                              1 – 2 km
                              <span className="font-normal text-blue-600/80">
                                ({schools1To2km.length} school
                                {schools1To2km.length !== 1 ? "s" : ""})
                              </span>
                            </span>
                            <ChevronDown
                              size={16}
                              className={`text-blue-600 shrink-0 transition-transform duration-200 ${
                                schools1To2kmOpen ? "rotate-180" : ""
                              }`}
                              aria-hidden
                            />
                          </button>
                          {schools1To2kmOpen && (
                            <div className="grid gap-2 p-2 pt-0 bg-blue-50/30">
                              {schools1To2km.map((school, idx) => (
                                <div
                                  key={`s2-${school.name}-${idx}`}
                                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white border border-blue-100 hover:border-blue-200 transition-colors"
                                >
                                  <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-blue-50 border border-blue-100 shrink-0">
                                    <GraduationCap size={13} className="text-blue-500" aria-hidden />
                                  </div>
                                  <span className="flex-1 text-sm font-medium text-gray-700 leading-snug">
                                    {school.name}
                                  </span>
                                  <span className="shrink-0 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full">
                                    {Math.round(school.distanceM)} m
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Source note */}
                    <p className="mt-3 text-xs text-gray-400 leading-relaxed">
                      Primary school data sourced from OneMap (MOE). Distances are
                      approximate —{" "}
                      <a
                        href="https://www.onemap.gov.sg/school"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#E4000A] hover:underline font-medium"
                      >
                        verify eligibility on OneMap
                      </a>{" "}
                      before registration.
                    </p>
                  </div>
                ) : (
                  <div className="flex items-start gap-3 px-4 py-3 rounded-xl bg-gray-50 border border-gray-100">
                    <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-white border border-gray-200 shrink-0 mt-0.5">
                      <GraduationCap size={13} className="text-gray-400" aria-hidden />
                    </div>
                    <p className="text-sm text-gray-500">
                      No primary schools found within 2 km. Adding a postal code or
                      street address may improve results.
                    </p>
                  </div>
                )}
              </div>

              {(nearbyMalls.length > 0 || nearbyHawkerCentres.length > 0) && (
                <div className="pt-6 border-t border-gray-200 space-y-4">
                  {nearbyMalls.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900 mb-3">
                        Nearby malls
                      </h3>
                      <ul className="space-y-2">
                        {nearbyMalls.map((mall, idx) => (
                          <li
                            key={`m-${mall.name}-${idx}`}
                            className="flex justify-between gap-4 text-sm text-gray-700"
                          >
                            <span>{mall.name}</span>
                            <span className="text-gray-500 shrink-0">
                              {Math.round(mall.distanceM)} m
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {nearbyHawkerCentres.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900 mb-3">
                        Nearby food centres
                      </h3>
                      <ul className="space-y-2">
                        {nearbyHawkerCentres.map((hawker, idx) => (
                          <li
                            key={`h-${hawker.name}-${idx}`}
                            className="flex justify-between gap-4 text-sm text-gray-700"
                          >
                            <span>{hawker.name}</span>
                            <span className="text-gray-500 shrink-0">
                              {Math.round(hawker.distanceM)} m
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
            </div>
          </div>{/* ← closes lg:col-span-2 left column */}

          {/* RIGHT SIDEBAR – AGENT */}
          <aside className="lg:col-span-1">
            <div className="border border-gray-100 rounded-2xl p-6 sticky top-24 bg-white shadow-sm">
              
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-6">
                Listed By
              </h3>

              {/* Agent Profile Image */}
              <div className="flex items-center gap-4 mb-6">
                <div className="relative w-14 h-14 rounded-full overflow-hidden border border-gray-100 flex-shrink-0">
                  <Image
                    src={agentId?.profileImage ?? "/profile_image.jpg"}
                    fill
                    alt={agentId?.name ?? "Agent"}
                    className="object-cover"
                  />
                </div>
                <div>
                  <p className="font-bold text-gray-900">
                    {agentId?.name ?? "Not Available"}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {agentId?.role ?? "Real Estate Agent"}
                  </p>
                </div>
              </div>

              {/* MAIN CTA BUTTON */}
              <button
                onClick={handleContactAgent}
                className="w-full bg-[#E4000A] hover:bg-[#c90009] active:bg-[#a10007] text-white font-semibold py-3 px-4 rounded-xl transition-colors duration-200 flex items-center justify-center gap-2 mb-3 shadow-sm"
              >
                <Phone size={18} />
                Call Agent
              </button>

              {/* SHARE BUTTON */}
              <button
                onClick={handleShare}
                className="w-full bg-white border border-gray-200 hover:border-[#E4000A] hover:text-[#E4000A] text-gray-700 font-semibold py-3 px-4 rounded-xl transition-colors duration-200 flex items-center justify-center gap-2 mb-6"
              >
                <Share2 size={18} />
                Share Property
              </button>

              {/* CONTACT INFO */}
              <div className="space-y-3 text-sm pt-6 border-t border-gray-100">
                {agentId?.phone && (
                  <div className="flex items-center gap-3">
                    <Phone size={16} className="text-[#E4000A] flex-shrink-0" />
                    <a
                      href={`tel:${agentId.phone}`}
                      className="text-gray-600 hover:text-[#E4000A] font-medium transition-colors"
                    >
                      {agentId.phone}
                    </a>
                  </div>
                )}
                {agentId?.email && (
                  <div className="flex items-center gap-3">
                    <Mail size={16} className="text-[#E4000A] flex-shrink-0" />
                    <a
                      href={`mailto:${agentId.email}`}
                      className="text-gray-600 hover:text-[#E4000A] font-medium transition-colors truncate"
                    >
                      {agentId.email}
                    </a>
                  </div>
                )}
                {createdAt && (
                  <div className="flex items-center gap-3">
                    <Calendar
                      size={16}
                      className="text-gray-400 flex-shrink-0"
                    />
                    <span className="text-gray-500 text-xs">
                      Listed: {new Date(createdAt).toLocaleDateString()}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>

        {/* FULLSCREEN MEDIA MODAL */}
        {modalOpen && (
          <div className="fixed inset-0 bg-white/95 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <button
              onClick={(): void => setModalOpen(false)}
              className="absolute top-6 right-6 text-gray-500 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 p-2 rounded-full transition-all"
              aria-label="Close modal"
            >
              <X size={24} />
            </button>

            <button
              onClick={prevImage}
              className="absolute left-4 sm:left-8 text-gray-500 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 p-3 rounded-full transition-all"
              aria-label="Previous image"
            >
              <ChevronLeft size={24} />
            </button>

            <div className="relative w-full h-[85vh] max-w-5xl rounded-2xl overflow-hidden shadow-2xl bg-black/5">
              {isVideoUrl(currentMedia) ? (
                <video
                  src={currentMedia}
                  controls
                  autoPlay
                  className="w-full h-full object-contain"
                />
              ) : (
                <Image
                  src={currentMedia}
                  alt={propertyTitle}
                  fill
                  className="object-contain"
                  onError={(e: any): void => {
                    e.currentTarget.src =
                      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&h=400";
                  }}
                />
              )}
            </div>

            <button
              onClick={nextImage}
              className="absolute right-4 sm:right-8 text-gray-500 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 p-3 rounded-full transition-all"
              aria-label="Next image"
            >
              <ChevronRight size={24} />
            </button>

            {/* Media Counter in Modal */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs font-semibold px-4 py-2 rounded-full shadow-lg">
              {imageIndex + 1} / {galleryMedia.length}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}