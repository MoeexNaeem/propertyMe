"use client";
import Link from "next/link";
import Image from "next/image";
import { BedDouble, Bath, Ruler, Heart, MapPin, ArrowRight } from "lucide-react";
import { useState, useEffect, FC, MouseEvent } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { firstImageUrl } from "@/lib/media";

interface IProperty {
  _id?: string;
  propertyTitle?: string;
  price?: number;
  bedrooms?: number;
  bathrooms?: number;
  landSize?: number | null;
  builtUp?: number;
  district?: string;
  images?: string[];
  status?: string;
  listingType?: string;
  propertyType?: string;
}

interface PropertyCardProps {
  property: IProperty;
  isFavoritedByUser?: boolean;
  onFavoriteChange?: () => void;
  /** Pass true for the first ~6 cards (above-the-fold) to skip lazy-loading */
  priority?: boolean;
}

const PropertyCard: FC<PropertyCardProps> = ({
  property,
  isFavoritedByUser = false,
  onFavoriteChange,
  priority = false,
}) => {
  const { user, isBuyer } = useAuth();
  const [isFavorite, setIsFavorite] = useState<boolean>(isFavoritedByUser);
  const [loadingFavorite, setLoadingFavorite] = useState<boolean>(false);

  if (!property) return null;

  const {
    _id,
    propertyTitle,
    price,
    bedrooms,
    bathrooms,
    landSize,
    builtUp,
    district,
    images,
    listingType,
    propertyType,
  } = property;

  const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&h=400";

  const rawImageUrl = firstImageUrl(images, FALLBACK_IMAGE);

  const [imageUrl, setImageUrl] = useState<string>(rawImageUrl);

  // Reset image URL if property images change
  useEffect(() => {
    setImageUrl(firstImageUrl(images, FALLBACK_IMAGE));
  }, [images]);

  const isForRent = listingType === "For Rent";

  useEffect(() => {
    if (user && isBuyer && !isFavoritedByUser) {
      checkFavoriteStatus();
    } else if (isFavoritedByUser) {
      setIsFavorite(true);
    }
  }, [user, isBuyer, _id, isFavoritedByUser]);

  const checkFavoriteStatus = async () => {
    if (!_id) return;
    try {
      const res = await fetch(`/api/buyer/favorites/${_id}`, { method: "GET" });
      setIsFavorite(res.ok);
    } catch (err) {
      setIsFavorite(false);
    }
  };

  const handleFavoriteClick = async (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user || !isBuyer || !_id) {
      window.location.href = "/login";
      return;
    }
    try {
      setLoadingFavorite(true);
      const method = isFavorite ? "DELETE" : "POST";
      const endpoint = isFavorite ? `/api/buyer/favorites/${_id}` : "/api/buyer/favorites";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        ...(method === "POST" && { body: JSON.stringify({ propertyId: _id }) }),
      });
      if (res.ok) {
        setIsFavorite(!isFavorite);
        onFavoriteChange?.();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingFavorite(false);
    }
  };

  const displaySize = builtUp || landSize;

  return (
    <Link href={`/properties/${_id || "#"}`} className="group block h-full outline-none">
      <div className="bg-white border border-gray-200 rounded-sm overflow-hidden transition-all duration-300 hover:border-red-600 hover:shadow-[0_8px_30px_rgb(0,0,0,0.06)] hover:-translate-y-1 flex flex-col h-full">
        
        {/* IMAGE SECTION */}
        <div className="relative aspect-[16/10] overflow-hidden bg-gray-50">
          <Image
            src={imageUrl}
            alt={propertyTitle || "Property"}
            fill
            className="object-cover transition-transform duration-700 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            priority={priority}
            loading={priority ? "eager" : "lazy"}
            quality={75}
            onError={() =>
              setImageUrl(
                "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&h=400"
              )
            }
          />

          {/* Status Badge */}
          <div className="absolute top-3 left-3">
            <span className="inline-flex items-center px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest bg-white text-red-600 border border-gray-100 rounded-sm shadow-sm">
              {isForRent ? "For Rent" : "For Sale"}
            </span>
          </div>

          {/* Favorite Button */}
          {user && isBuyer && (
            <button
              onClick={handleFavoriteClick}
              disabled={loadingFavorite}
              className="absolute top-3 right-3 p-2 bg-white/90 backdrop-blur-sm border border-gray-100 rounded-sm shadow-sm hover:bg-white hover:border-red-200 transition-all duration-200"
              aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
            >
              <Heart
                size={15}
                strokeWidth={isFavorite ? 2.5 : 2}
                className={`transition-all duration-300 ${
                  isFavorite ? "fill-red-600 text-red-600 scale-110" : "text-gray-400 hover:text-red-500"
                }`}
              />
            </button>
          )}
          
          {/* Subtle bottom border on image to separate from content cleanly */}
          <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-gray-200 to-transparent opacity-50"></div>
        </div>

        {/* CONTENT SECTION */}
        <div className="p-5 flex flex-col flex-grow relative">
          
          {/* Price & Hover Arrow */}
          <div className="flex justify-between items-end mb-2">
            <p className="font-bold text-2xl text-red-600 tracking-tight">
              S${price?.toLocaleString()}
              {isForRent && <span className="text-xs font-medium text-gray-400 ml-1 uppercase tracking-wider">/ mo</span>}
            </p>
            <ArrowRight size={18} className="text-red-600 opacity-0 -translate-x-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0" />
          </div>

          {/* Title & Type */}
          <h3 className="font-semibold text-gray-900 text-base leading-snug line-clamp-2 mb-1 group-hover:text-red-600 transition-colors duration-200">
            {propertyTitle}
          </h3>
          
          {propertyType && (
            <p className="text-gray-400 text-xs uppercase tracking-wide mb-3 line-clamp-1">
              {propertyType}
            </p>
          )}

          {/* Location */}
          <div className="flex items-start gap-1.5 text-gray-500 mb-5">
            <MapPin size={14} strokeWidth={2} className="text-red-500 shrink-0 mt-0.5" />
            <span className="text-sm font-medium line-clamp-1">{district || "Singapore"}</span>
          </div>

          {/* Stats - Tightly Grouped with Crisp Dividers */}
          <div className="mt-auto flex items-center gap-3 border-t border-gray-100 pt-4">
            <div className="flex items-center gap-1.5" title="Bedrooms">
              <BedDouble size={16} strokeWidth={1.5} className="text-gray-400 group-hover:text-red-500 transition-colors" />
              <span className="text-sm font-semibold text-gray-800">{bedrooms || 0}</span>
            </div>
            
            <div className="w-[1px] h-4 bg-gray-200"></div> {/* Crisp Divider */}
            
            <div className="flex items-center gap-1.5" title="Bathrooms">
              <Bath size={16} strokeWidth={1.5} className="text-gray-400 group-hover:text-red-500 transition-colors" />
              <span className="text-sm font-semibold text-gray-800">{bathrooms || 0}</span>
            </div>
            
            <div className="w-[1px] h-4 bg-gray-200"></div> {/* Crisp Divider */}
            
            <div className="flex items-center gap-1.5" title="Square Feet">
              <Ruler size={16} strokeWidth={1.5} className="text-gray-400 group-hover:text-red-500 transition-colors" />
              <span className="text-sm font-semibold text-gray-800">
                {(displaySize || 0).toLocaleString()}
                <span className="text-xs font-medium text-gray-400 ml-1">sqft</span>
              </span>
            </div>
          </div>
          
        </div>
      </div>
    </Link>
  );
};

export default PropertyCard;