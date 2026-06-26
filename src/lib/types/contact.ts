/**
 * Contact Submission type definitions
 */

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

export interface ContactSubmission {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  interest: ContactInterest | string;
  message: string;
  status: SubmissionStatus;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
  updatedAt: Date;
  respondedAt?: Date | null;
  respondedBy?: string | null;
  notes?: string | null;
  agentId?: string;
  propertyId?: string;
  eventType?: string;
  source?: string;
}

export interface ContactSubmissionFilters {
  status?: SubmissionStatus | "all";
  interest?: string;
  startDate?: Date;
  endDate?: Date;
  search?: string;
  page?: number;
  limit?: number;
}

export interface ContactSubmissionResponse {
  success: boolean;
  message: string;
  data?: ContactSubmission | ContactSubmission[];
  error?: string;
  total?: number;
  page?: number;
  pages?: number;
}
