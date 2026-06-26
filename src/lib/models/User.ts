import mongoose, { Document, Schema, Model } from "mongoose";

// ============ ENUMS ============

export enum UserRole {
  AGENT = "agent",
  ADMIN = "admin",
  BUYER = "buyer",
}

export enum AdminRole {
  SUPER_ADMIN = "super_admin",
  SUB_ADMIN = "sub_admin",
}

export enum AdminStatus {
  ACTIVE = "active",
  INACTIVE = "inactive",
}

export enum VerificationStatus {
  PENDING = "pending",
  VERIFIED = "verified",
  REJECTED = "rejected",
}

export enum CeaDatasetCheckStatus {
  NOT_CHECKED = "not_checked",
  MATCHED = "matched",
  NOT_FOUND = "not_found",
  NAME_MISMATCH = "name_mismatch",
  EXPIRED = "expired",
  ERROR = "error",
}

export enum CeaPhoneCheckStatus {
  NOT_CHECKED = "not_checked",
  VERIFIED = "verified",
  FAILED = "failed",
  UNAVAILABLE = "unavailable",
  FORMAT_VALIDATED = "format_validated",
}

// ============ INTERFACES ============

interface ProfileImage {
  url?: string;
  public_id?: string;
}

interface BuyerProfile {
  // Legacy
  interests?: string[];
  minBudget?: number;
  maxBudget?: number;
  preferredDistricts?: string[];
  preferredPropertyTypes?: string[];
  phone?: string;
  minBedrooms?: number;
  maxBedrooms?: number;
  preferredMrt?: string[];
  preferredTenure?: string[];
  preferredCondition?: string[];
  // Full questionnaire fields
  listingType?: string[];           // "sale" | "rent"
  searchDuration?: string;          // "Just started" | "<1 month" | …
  propertiesSeen?: string;          // "0" | "1-5" | …
  firstChoiceDistrict?: string;     // single district
  secondChoiceDistrict?: string;    // legacy — use otherPreferredDistricts
  otherPreferredDistricts?: string[]; // Q7 multi-select
  preferredFacing?: string[];       // N / NE / S …
  parkingLots?: string;             // "1" | "2" | … | "6+"
  budgetRange?: string;             // "<$1M" | "$1M+" | …
  moveInTimeline?: string;          // "<3 mths" | "3 mths+" | …
  hasAgent?: string;                // "yes" | "no"
  landSizeMin?: number;
  landSizeMax?: number;
  needToSell?: string;              // "yes" | "no"
  needIPA?: string;                 // "yes" | "no"
  mustHaveFeatures?: string[];      // "Lift" | "Pool" | …
}

export interface IUser {
  role: UserRole;
  adminRole?: AdminRole | null;
  adminStatus?: AdminStatus;
  name: string;
  email: string;
  password: string;
  phone?: string;
  ceaRegistrationNumber?: string;
  designation?: string;
  profileImage?: ProfileImage;
  buyerProfile?: BuyerProfile;
  isVerified?: boolean;
  verificationStatus?: VerificationStatus;
  ceaDatasetCheckStatus?: CeaDatasetCheckStatus;
  ceaDatasetCheckedAt?: Date;
  ceaDatasetMatchedName?: string | null;
  ceaDatasetRegistrationStartDate?: Date | null;
  ceaDatasetRegistrationEndDate?: Date | null;
  ceaDatasetError?: string | null;
  ceaPhoneCheckStatus?: CeaPhoneCheckStatus;
  ceaPhoneCheckedAt?: Date;
  ceaPhoneCheckError?: string | null;
  resetToken?: string;
  resetTokenExpiry?: Date;
  isDeleted?: boolean;
  deletedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
  // Subscription fields (agent-only)
  plan?: "starter" | "standard" | "pro";
  subscriptionStatus?: "active" | "inactive" | "past_due" | "canceled" | "trialing";
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  currentPeriodEnd?: Date;
  cancelAtPeriodEnd?: boolean;
}

export interface IUserDocument extends IUser, Document {}

// ============ SCHEMA ============

const UserSchema = new Schema<IUserDocument>(
  {
    role: {
      type: String,
      enum: Object.values(UserRole),
      default: UserRole.AGENT,
    },

    /* -------------------------
       Admin-specific fields
    -------------------------- */
    adminRole: {
      type: String,
      enum: Object.values(AdminRole),
      default: null,
      required: function (this: IUserDocument): boolean {
        return this.role === UserRole.ADMIN;
      },
    },

    adminStatus: {
      type: String,
      enum: Object.values(AdminStatus),
      default: AdminStatus.ACTIVE,
      required: function (this: IUserDocument): boolean {
        return this.role === UserRole.ADMIN;
      },
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    phone: {
      type: String,
      trim: true,
    },

    ceaRegistrationNumber: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },

    designation: {
      type: String,
      default: "Property Agent",
      trim: true,
    },

    /* -------------------------
       Profile Image (Bunny Storage + CDN)
    -------------------------- */
    profileImage: {
      url: String,
      public_id: String,
    },

    /* -------------------------
       Buyer-specific fields
    -------------------------- */
    buyerProfile: {
      interests: [String],
      maxBudget: Number,
      minBudget: Number,
      preferredDistricts: [String],
      preferredPropertyTypes: [String],
      phone: { type: String, trim: true },
      minBedrooms: Number,
      maxBedrooms: Number,
      preferredMrt: [String],
      preferredTenure: [String],
      preferredCondition: [String],
      // Full questionnaire
      listingType: [String],
      searchDuration: String,
      propertiesSeen: String,
      firstChoiceDistrict: String,
      secondChoiceDistrict: String,
      otherPreferredDistricts: [String],
      preferredFacing: [String],
      parkingLots: String,
      budgetRange: String,
      moveInTimeline: String,
      hasAgent: String,
      landSizeMin: Number,
      landSizeMax: Number,
      needToSell: String,
      needIPA: String,
      mustHaveFeatures: [String],
    },

    isVerified: {
      type: Boolean,
      default: false,
    },

    verificationStatus: {
      type: String,
      enum: Object.values(VerificationStatus),
      default: VerificationStatus.PENDING,
    },

    /* -------------------------
       CEA dataset verification (system check; admin confirms final)
    -------------------------- */
    ceaDatasetCheckStatus: {
      type: String,
      enum: Object.values(CeaDatasetCheckStatus),
      default: CeaDatasetCheckStatus.NOT_CHECKED,
      index: true,
    },
    ceaDatasetCheckedAt: {
      type: Date,
    },
    ceaDatasetMatchedName: {
      type: String,
      trim: true,
      default: null,
    },
    ceaDatasetRegistrationStartDate: {
      type: Date,
      default: null,
    },
    ceaDatasetRegistrationEndDate: {
      type: Date,
      default: null,
    },
    ceaDatasetError: {
      type: String,
      default: null,
    },
    ceaPhoneCheckStatus: {
      type: String,
      enum: Object.values(CeaPhoneCheckStatus),
      default: CeaPhoneCheckStatus.NOT_CHECKED,
    },
    ceaPhoneCheckedAt: { type: Date },
    ceaPhoneCheckError: { type: String, default: null },

    /* -------------------------
       Subscription fields (agent-only)
    -------------------------- */
    plan: {
      type: String,
      enum: ["starter", "standard", "pro"],
      default: "starter",
    },

    subscriptionStatus: {
      type: String,
      enum: ["active", "inactive", "past_due", "canceled", "trialing"],
      default: "inactive",
    },

    stripeCustomerId: { type: String },
    stripeSubscriptionId: { type: String },
    currentPeriodEnd: { type: Date },
    cancelAtPeriodEnd: { type: Boolean, default: false },

    /* -------------------------
       Reset password fields
    -------------------------- */
    resetToken: String,
    resetTokenExpiry: Date,

    /* -------------------------
       Soft Delete Fields
    -------------------------- */
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
      index: true,
    },
  },
  { timestamps: true }
);

// ============ INDEXES (Performance Optimization) ============
// Index on role for fast filtering by user type (agent, buyer, admin)
UserSchema.index({ role: 1 });
// Index on createdAt for sorted queries (newest users ficrst)
UserSchema.index({ createdAt: -1 });
// Compound index for admin queries
UserSchema.index({ role: 1, adminRole: 1 });
// Subscription lookup indexes
UserSchema.index({ stripeCustomerId: 1 }, { sparse: true });
UserSchema.index({ plan: 1 });
// Note: email and ceaRegistrationNumber have auto-created indexes via unique: true

// ============ MODEL ============

export const User: Model<IUserDocument> =
  mongoose.models.User || mongoose.model<IUserDocument>("User", UserSchema);

export default User;
