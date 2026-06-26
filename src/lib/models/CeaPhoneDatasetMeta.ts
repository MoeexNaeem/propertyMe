import mongoose, { Document, Model, Schema } from "mongoose";

export interface ICeaPhoneDatasetMeta {
  key: "current";
  datasetHash: string;
  sourcePath: string;
  importedAt: Date;
  rowCount: number;
}

export interface ICeaPhoneDatasetMetaDocument extends ICeaPhoneDatasetMeta, Document {}

const CeaPhoneDatasetMetaSchema = new Schema<ICeaPhoneDatasetMetaDocument>(
  {
    key: { type: String, enum: ["current"], required: true, unique: true },
    datasetHash: { type: String, required: true, index: true },
    sourcePath: { type: String, required: true },
    importedAt: { type: Date, required: true },
    rowCount: { type: Number, required: true },
  },
  { timestamps: true }
);

export const CeaPhoneDatasetMeta: Model<ICeaPhoneDatasetMetaDocument> =
  mongoose.models.CeaPhoneDatasetMeta ||
  mongoose.model<ICeaPhoneDatasetMetaDocument>(
    "CeaPhoneDatasetMeta",
    CeaPhoneDatasetMetaSchema
  );

export default CeaPhoneDatasetMeta;
