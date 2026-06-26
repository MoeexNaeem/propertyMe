import mongoose, { Document, Schema, Model } from "mongoose";

// ============ ENUMS ============

export enum ContactInterest {
  BUYING = "Buying a property",
  SELLING = "Selling a property",
  INVESTMENT = "Investment opportunities",
  OTHER = "Other inquiry",
}

export enum SubmissionStatus {
  NEW = "new",
  REVIEWED = "reviewed",
  CONTACTED = "contacted",
  RESOLVED = "resolved",
}

// ============ INTERFACES ============

export type ContactLeadEventType =
  | "contact_form"
  | "whatsapp_click"
  | "phone_click"
  | "email_click";

export type ContactLeadSource =
  | "property_detail"
  | "agent_card"
  | "listings"
  | "contact_page";

export interface IContactSubmission {
  name: string;
  email: string;
  phone?: string;
  interest: ContactInterest | string;
  message: string;
  status?: SubmissionStatus;
  ipAddress?: string;
  userAgent?: string;
  createdAt?: Date;
  updatedAt?: Date;
  respondedAt?: Date;
  respondedBy?: string;
  notes?: string;
  /** Which agent this lead is about */
  agentId?: mongoose.Types.ObjectId;
  /** Which property triggered this lead (if from property detail page) */
  propertyId?: mongoose.Types.ObjectId;
  /** What type of lead event */
  eventType: ContactLeadEventType;
  /** Where the click / submission happened */
  source: ContactLeadSource;
}

export interface IContactSubmissionDocument
  extends IContactSubmission,
    Document {}

// ============ SCHEMA ============

const ContactSubmissionSchema = new Schema<IContactSubmissionDocument>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, "Invalid email"],
    },

    phone: {
      type: String,
      trim: true,
      maxlength: 20,
    },

    interest: {
      type: String,
      enum: Object.values(ContactInterest),
      required: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 5000,
    },

    status: {
      type: String,
      enum: Object.values(SubmissionStatus),
      default: SubmissionStatus.NEW,
    },

    ipAddress: {
      type: String,
      default: null,
    },

    userAgent: {
      type: String,
      default: null,
    },

    respondedAt: {
      type: Date,
      default: null,
    },

    respondedBy: {
      type: String,
      default: null,
    },

    notes: {
      type: String,
      trim: true,
      default: null,
    },

    agentId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },

    propertyId: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      index: true,
    },

    eventType: {
      type: String,
      enum: ["contact_form", "whatsapp_click", "phone_click", "email_click"],
      default: "contact_form",
    },

    source: {
      type: String,
      enum: ["property_detail", "agent_card", "listings", "contact_page"],
      default: "contact_page",
    },
  },
  {
    timestamps: true,
  }
);

ContactSubmissionSchema.index({ agentId: 1, createdAt: -1 });
ContactSubmissionSchema.index({ propertyId: 1, createdAt: -1 });
ContactSubmissionSchema.index({ eventType: 1 });

// ============ MODEL ============

const ContactSubmission: Model<IContactSubmissionDocument> =
  mongoose.models.ContactSubmission ||
  mongoose.model<IContactSubmissionDocument>(
    "ContactSubmission",
    ContactSubmissionSchema
  );

export default ContactSubmission;
