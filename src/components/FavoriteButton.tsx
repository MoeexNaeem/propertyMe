"use client";

import { useState, FC, MouseEvent } from "react";
import { Heart } from "lucide-react";

// ============ TYPES ============

interface FavoriteButtonProps {
  propertyId: string;
  initialIsFavorited?: boolean;
}

interface FavoriteResponse {
  error?: string;
  success?: boolean;
}

// ============ COMPONENT ============

const FavoriteButton: FC<FavoriteButtonProps> = ({
  propertyId,
  initialIsFavorited = false,
}) => {
  const [isFavorited, setIsFavorited] = useState<boolean>(initialIsFavorited);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const handleToggleFavorite = async (
    e: MouseEvent<HTMLButtonElement>
  ): Promise<void> => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (isFavorited) {
        // Remove from favorites
        const res = await fetch(`/api/buyer/favorites/${propertyId}`, {
          method: "DELETE",
        });

        if (!res.ok) {
          const data: FavoriteResponse = await res.json();
          setError(data.error || "Failed to remove favorite");
          return;
        }

        setIsFavorited(false);
      } else {
        // Add to favorites
        const res = await fetch("/api/buyer/favorites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ propertyId }),
        });

        if (!res.ok) {
          const data: FavoriteResponse = await res.json();
          setError(data.error || "Failed to add favorite");
          return;
        }

        setIsFavorited(true);
      }
    } catch (err) {
      setError("An error occurred");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={handleToggleFavorite}
        disabled={loading}
        className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition
          bg-gray-100 hover:bg-gray-200 disabled:opacity-50"
        title={isFavorited ? "Remove from favorites" : "Add to favorites"}
      >
        <Heart
          size={20}
          fill={isFavorited ? "currentColor" : "none"}
          className={isFavorited ? "text-red-500" : "text-gray-600"}
        />
        {isFavorited ? "Saved" : "Save"}
      </button>
      {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
    </>
  );
};

export default FavoriteButton;
