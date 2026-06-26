import mongoose, { Document, Model, Schema } from "mongoose";

export interface ICeaRegisterEntry {
  registrationNo: string;
  salespersonName: string;
  salespersonNameNormalized: string;
  registrationStartDate?: Date | null;
  registrationEndDate?: Date | null;
  estateAgentName?: string | null;
  estateAgentLicenseNo?: string | null;
  datasetHash: string;
  importedAt: Date;
}

export interface ICeaRegisterEntryDocument extends ICeaRegisterEntry, Document {}

const CeaRegisterEntrySchema = new Schema<ICeaRegisterEntryDocument>(
  {
    registrationNo: { type: String, required: true, trim: true, index: true },
    salespersonName: { type: String, required: true, trim: true },
    salespersonNameNormalized: { type: String, required: true, trim: true, index: true },
    registrationStartDate: { type: Date, default: null },
    registrationEndDate: { type: Date, default: null },
    estateAgentName: { type: String, default: null, trim: true },
    estateAgentLicenseNo: { type: String, default: null, trim: true },
    datasetHash: { type: String, required: true, index: true },
    importedAt: { type: Date, required: true, index: true },
  },
  { timestamps: true }
);

// A registration number should be unique for a given dataset version/hash.
CeaRegisterEntrySchema.index(
  { registrationNo: 1, datasetHash: 1 },
  { unique: true }
);

export const CeaRegisterEntry: Model<ICeaRegisterEntryDocument> =
  mongoose.models.CeaRegisterEntry ||
  mongoose.model<ICeaRegisterEntryDocument>("CeaRegisterEntry", CeaRegisterEntrySchema);

export default CeaRegisterEntry;

