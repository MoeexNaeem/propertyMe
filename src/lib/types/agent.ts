/**
 * Agent type definitions
 * Maps to User model with role="agent"
 */

export enum VerificationStatus {
  PENDING = "pending",
  VERIFIED = "verified",
  REJECTED = "rejected",
}

export interface ProfileImage {
  url?: string;
  public_id?: string;
}

export interface Agent {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  designation?: string;
  profileImage?: ProfileImage;
  ceaRegistrationNumber?: string;
  verificationStatus?: VerificationStatus;
  createdAt?: Date;
  updatedAt?: Date;
}
