import mongoose, { Document, Model, Schema } from "mongoose";

export interface ICeaPhoneRegisterEntry {
  registrationNo: string;
  phoneNormalized: string;
  datasetHash: string;
  importedAt: Date;
}

export interface ICeaPhoneRegisterEntryDocument
  extends ICeaPhoneRegisterEntry,
    Document {}

const CeaPhoneRegisterEntrySchema = new Schema<ICeaPhoneRegisterEntryDocument>(
  {
    registrationNo: { type: String, required: true, index: true },
    phoneNormalized: { type: String, required: true, index: true },
    datasetHash: { type: String, required: true, index: true },
    importedAt: { type: Date, required: true },
  },
  { timestamps: false }
);

CeaPhoneRegisterEntrySchema.index(
  { registrationNo: 1, phoneNormalized: 1, datasetHash: 1 },
  { unique: true }
);

export const CeaPhoneRegisterEntry: Model<ICeaPhoneRegisterEntryDocument> =
  mongoose.models.CeaPhoneRegisterEntry ||
  mongoose.model<ICeaPhoneRegisterEntryDocument>(
    "CeaPhoneRegisterEntry",
    CeaPhoneRegisterEntrySchema
  );

export default CeaPhoneRegisterEntry;
