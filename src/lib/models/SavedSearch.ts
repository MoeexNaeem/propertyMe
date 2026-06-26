import mongoose, { Document, Schema } from "mongoose";

export interface ISavedSearchFilters {
  listingType?: string[];
  propertyTypes?: string[];
  districts?: string[];
  priceMin?: number;
  priceMax?: number;
  minBedrooms?: number;
  maxBedrooms?: number;
  tenure?: string[];
  facing?: string[];
  mrt?: string[];
  condition?: string[];
  landSizeMin?: number;
  landSizeMax?: number;
  amenities?: string[];
}

export interface ISavedSearch extends Document {
  buyerId: mongoose.Types.ObjectId;
  name: string;
  filters: ISavedSearchFilters;
  alertEnabled: boolean;
  lastAlertedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const SavedSearchFiltersSchema = new Schema<ISavedSearchFilters>(
  {
    listingType: [String],
    propertyTypes: [String],
    districts: [String],
    priceMin: Number,
    priceMax: Number,
    minBedrooms: Number,
    maxBedrooms: Number,
    tenure: [String],
    facing: [String],
    mrt: [String],
    condition: [String],
    landSizeMin: Number,
    landSizeMax: Number,
    amenities: [String],
  },
  { _id: false }
);

const SavedSearchSchema = new Schema<ISavedSearch>(
  {
    buyerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    filters: { type: SavedSearchFiltersSchema, default: {} },
    alertEnabled: { type: Boolean, default: true },
    lastAlertedAt: { type: Date },
  },
  { timestamps: true }
);

SavedSearchSchema.index({ alertEnabled: 1 });

const SavedSearch =
  mongoose.models.SavedSearch ||
  mongoose.model<ISavedSearch>("SavedSearch", SavedSearchSchema);

export default SavedSearch;
