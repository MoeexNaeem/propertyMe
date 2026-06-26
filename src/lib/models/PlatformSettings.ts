import mongoose, { Document, Schema } from "mongoose";

export interface IPlanLimitsConfig {
  starter: number;
  standard: number;
  /** null or 0 = unlimited listings */
  pro: number | null;
}

export interface IPlatformSettings extends Document {
  key: "default";
  planLimits: IPlanLimitsConfig;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PlatformSettingsSchema = new Schema<IPlatformSettings>(
  {
    key: { type: String, required: true, unique: true, default: "default" },
    planLimits: {
      starter: { type: Number, default: 100, min: 1 },
      standard: { type: Number, default: 500, min: 1 },
      pro: { type: Number, default: null },
    },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

const PlatformSettings =
  mongoose.models.PlatformSettings ||
  mongoose.model<IPlatformSettings>("PlatformSettings", PlatformSettingsSchema);

export default PlatformSettings;
