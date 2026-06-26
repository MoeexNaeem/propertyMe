import mongoose, { Schema, Document } from "mongoose";

export interface IPropertyShareLink extends Document {
  token: string;
  propertyId: mongoose.Types.ObjectId;
  createdByAgentId: mongoose.Types.ObjectId;
  hideListingAgent: boolean;
  expiresAt: Date;
  revokedAt?: Date;
}

const PropertyShareLinkSchema = new Schema<IPropertyShareLink>(
  {
    token: { type: String, required: true, unique: true, index: true },
    propertyId: { type: Schema.Types.ObjectId, ref: "Property", required: true },
    createdByAgentId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    hideListingAgent: { type: Boolean, default: true },
    expiresAt: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 },
    },
    revokedAt: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.models.PropertyShareLink ||
  mongoose.model<IPropertyShareLink>(
    "PropertyShareLink",
    PropertyShareLinkSchema
  );
