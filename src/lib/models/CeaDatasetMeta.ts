import mongoose, { Document, Model, Schema } from "mongoose";

export interface ICeaDatasetMeta {
  key: "current";
  datasetHash: string;
  sourcePath: string;
  importedAt: Date;
  rowCount: number;
}

export interface ICeaDatasetMetaDocument extends ICeaDatasetMeta, Document {}

const CeaDatasetMetaSchema = new Schema<ICeaDatasetMetaDocument>(
  {
    key: { type: String, enum: ["current"], required: true, unique: true },
    datasetHash: { type: String, required: true, index: true },
    sourcePath: { type: String, required: true },
    importedAt: { type: Date, required: true },
    rowCount: { type: Number, required: true },
  },
  { timestamps: true }
);

export const CeaDatasetMeta: Model<ICeaDatasetMetaDocument> =
  mongoose.models.CeaDatasetMeta ||
  mongoose.model<ICeaDatasetMetaDocument>("CeaDatasetMeta", CeaDatasetMetaSchema);

export default CeaDatasetMeta;

