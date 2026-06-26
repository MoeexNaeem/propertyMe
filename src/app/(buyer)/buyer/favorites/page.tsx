"use client";

import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useState, FC, ReactNode } from "react";
import PropertyCard from "@/components/PropertyCard";
import Link from "next/link";
import { Heart, ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

interface IProperty {
  _id?: string;
  id?: string;
  propertyTitle?: string;
  price?: number;
  bedrooms?: number;
  bathrooms?: number;
  landSize?: number;
  district?: string;
  images?: string[];
  status?: string;
}

interface FavoriteItem {
  _id: string;
  propertyId?: IProperty;
  property?: IProperty;
}

interface FavoritesApiResponse {
  favorites: FavoriteItem[];
}

const MyFavoritesPage: FC = (): ReactNode => {
  const { user, loading, isBuyer, isAgent } = useAuth();
  const router = useRouter();
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loadingFavorites, setLoadingFavorites] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  useEffect((): void => {
    // Redirect if not logged in or not a buyer
    if (!loading && (!user || (!isBuyer && !isAgent))) {
      router.push("/login");
      return;
    }

    if (user && (isBuyer || isAgent)) {
      fetchFavorites();
    }
  }, [user, loading, isBuyer, isAgent, router]);

  const fetchFavorites = async (): Promise<void> => {
    try {
      setLoadingFavorites(true);
      const res = await fetch("/api/buyer/favorites?limit=50");

      if (res.ok) {
        const data: FavoritesApiResponse = await res.json();
        setFavorites(data.favorites || []);
        setError("");
      } else {
        setError("Failed to load favorites");
      }
    } catch (err) {
      console.error("Fetch favorites error:", err);
      setError("An error occurred while loading favorites");
    } finally {
      setLoadingFavorites(false);
    }
  };

  if (loading || loadingFavorites) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <div className="inline-block">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      {/* Header */}
      <div className="mb-12">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-red-600 hover:text-red-700 mb-6 transition"
        >
          <ArrowLeft size={20} />
          <span>Back</span>
        </button>

        <h1 className="text-4xl font-bold text-gray-900 mb-3">My Favorites</h1>
        <p className="text-gray-600">
          {favorites.length === 0
            ? "You haven't favorited any properties yet"
            : `You have ${favorites.length} favorite${
                favorites.length !== 1 ? "s" : ""
              }`}
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
          {error}
        </div>
      )}

      {/* Favorites Grid */}
      {favorites.length === 0 ? (
        <div className="text-center py-16">
          <Heart size={48} className="mx-auto text-gray-300 mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            No favorites yet
          </h2>
          <p className="text-gray-600 mb-6">
            Start exploring properties and add them to your favorites!
          </p>
          <Link
            href="/listings"
            className="inline-block bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-semibold transition"
          >
            Browse Properties
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {favorites.map((favorite: FavoriteItem): ReactNode => {
            // Handle populated propertyId from API
            const property = favorite.propertyId || favorite.property || (favorite as unknown as IProperty);
            
            // Ensure property has required fields
            if (!property || !property._id) {
              return null;
            }
            
            return (
              <PropertyCard 
                key={favorite._id} 
                property={property}
                isFavoritedByUser={true}
                onFavoriteChange={() => fetchFavorites()}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyFavoritesPage;
