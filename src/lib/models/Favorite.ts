import mongoose, { Document, Schema, Model } from "mongoose";

// ============ INTERFACES ============

interface MainImage {
  url?: string;
  public_id?: string;
}

export interface IFavorite {
  buyerId: mongoose.Schema.Types.ObjectId;
  propertyId: mongoose.Schema.Types.ObjectId;
  propertyTitle: string;
  propertyType?: string;
  price?: number;
  bedrooms?: number;
  bathrooms?: number;
  mainImage?: MainImage;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IFavoriteDocument extends IFavorite, Document {}

// ============ SCHEMA ============

const FavoriteSchema = new Schema<IFavoriteDocument>(
  {
    buyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Property",
      required: true,
      index: true,
    },
    // Denormalized property data for quick access (avoid N+1 queries)
    propertyTitle: {
      type: String,
      required: true,
    },
    propertyType: String,
    price: Number,
    bedrooms: Number,
    bathrooms: Number,
    mainImage: {
      url: String,
      public_id: String,
    },
  },
  { timestamps: true }
);

// Prevent duplicate favorites - unique index on buyerId + propertyId
FavoriteSchema.index({ buyerId: 1, propertyId: 1 }, { unique: true });

// ============ MODEL ============

export const Favorite: Model<IFavoriteDocument> =
  mongoose.models.Favorite || mongoose.model<IFavoriteDocument>("Favorite", FavoriteSchema);

export default Favorite;
