"use client";

import { ChangeEvent, FormEvent, ReactNode, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  Loader,
  Phone,
  Upload,
} from "lucide-react";

type DatasetType = "cea" | "phone";

interface DatasetStatus {
  canonicalFilename: string;
  exists: boolean;
  rowCount: number | null;
  datasetHash: string | null;
  importedAt: string | null;
  fileModifiedAt: string | null;
}

interface DatasetsResponse {
  cea: DatasetStatus;
  phone: DatasetStatus;
}

async function readJsonResponse<T>(res: Response): Promise<T | null> {
  const text = await res.text();
  if (!text.trim()) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

function formatWhen(iso: string | null): string {
  if (!iso) return "Not imported yet";
  return new Date(iso).toLocaleString();
}

interface UploadCardProps {
  type: DatasetType;
  title: string;
  description: string;
  status: DatasetStatus | null;
  uploading: boolean;
  onUpload: (type: DatasetType, file: File) => Promise<void>;
}

function UploadCard({
  type,
  title,
  description,
  status,
  uploading,
  onUpload,
}: UploadCardProps): ReactNode {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedName, setSelectedName] = useState("");

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    setSelectedName(file?.name ?? "");
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    const file = inputRef.current?.files?.[0];
    if (!file) return;
    await onUpload(type, file);
    if (inputRef.current) inputRef.current.value = "";
    setSelectedName("");
  };

  const accent =
    type === "cea"
      ? {
          bar: "from-rose-600 to-rose-500",
          iconBg: "bg-rose-100",
          icon: "text-rose-600",
          badge: "bg-rose-100 text-rose-700",
          button: "bg-rose-600 hover:bg-rose-700",
        }
      : {
          bar: "from-sky-600 to-sky-500",
          iconBg: "bg-sky-100",
          icon: "text-sky-600",
          badge: "bg-sky-100 text-sky-700",
          button: "bg-sky-600 hover:bg-sky-700",
        };

  const Icon = type === "cea" ? FileSpreadsheet : Phone;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      <div className={`h-2 bg-gradient-to-r ${accent.bar}`} />
      <div className="p-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-lg ${accent.iconBg}`}>
              <Icon size={24} className={accent.icon} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">{title}</h3>
              <p className="text-sm text-gray-500 mt-0.5">{description}</p>
            </div>
          </div>
          <span className={`px-2 py-1 text-xs font-semibold rounded-full shrink-0 ${accent.badge}`}>
            {status?.exists ? "Active" : "Missing"}
          </span>
        </div>

        <div className="mb-5 rounded-lg bg-gray-50 border border-gray-100 p-4 text-sm space-y-2">
          <div className="flex justify-between gap-4">
            <span className="text-gray-500">Saved as</span>
            <span className="font-medium text-gray-900">{status?.canonicalFilename ?? "—"}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-gray-500">Rows in database</span>
            <span className="font-medium text-gray-900">
              {status?.rowCount != null ? status.rowCount.toLocaleString() : "—"}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-gray-500">Last imported</span>
            <span className="font-medium text-gray-900 text-right">
              {formatWhen(status?.importedAt ?? null)}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-gray-500">File updated</span>
            <span className="font-medium text-gray-900 text-right">
              {formatWhen(status?.fileModifiedAt ?? null)}
            </span>
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          <input
            ref={inputRef}
            type="file"
            accept=".csv,.xlsx,.xls,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={handleFileChange}
            className="block w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200"
          />
          {selectedName ? (
            <p className="text-xs text-gray-500">
              Selected: <span className="font-medium text-gray-700">{selectedName}</span> — will be
              saved as <span className="font-medium text-gray-900">{status?.canonicalFilename}</span>
            </p>
          ) : (
            <p className="text-xs text-gray-500">
              Upload CSV or Excel. Any filename is accepted; the server renames it to{" "}
              <span className="font-medium text-gray-900">{status?.canonicalFilename}</span>.
            </p>
          )}

          <button
            type="submit"
            disabled={uploading}
            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-white text-sm font-semibold transition disabled:opacity-60 ${accent.button}`}
          >
            {uploading ? <Loader size={16} className="animate-spin" /> : <Upload size={16} />}
            {uploading ? "Uploading…" : "Upload & Replace"}
          </button>
        </form>
      </div>
    </div>
  );
}

interface CeaDatasetUploadPanelProps {
  id?: string;
}

export function CeaDatasetUploadPanel({ id }: CeaDatasetUploadPanelProps): ReactNode {
  const [datasets, setDatasets] = useState<DatasetsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploadingType, setUploadingType] = useState<DatasetType | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadStatus = async (): Promise<void> => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/datasets", { credentials: "include" });
      const data = await readJsonResponse<DatasetsResponse & { error?: string }>(res);
      if (!res.ok) {
        setError(data?.error || "Failed to load dataset status.");
        return;
      }
      if (data) setDatasets({ cea: data.cea, phone: data.phone });
    } catch (err) {
      console.error("Failed to load datasets:", err);
      setError("Failed to load dataset status.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStatus();
  }, []);

  const handleUpload = async (type: DatasetType, file: File): Promise<void> => {
    setError("");
    setSuccess("");
    setUploadingType(type);

    try {
      const formData = new FormData();
      formData.append("type", type);
      formData.append("file", file);

      const res = await fetch("/api/admin/datasets", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const data = await readJsonResponse<{ message?: string; error?: string }>(res);
      if (!res.ok) {
        setError(data?.error || "Upload failed.");
        return;
      }

      setSuccess(data?.message || "Dataset uploaded successfully.");
      await loadStatus();
    } catch (err) {
      console.error("Dataset upload failed:", err);
      setError("Upload failed. Please try again.");
    } finally {
      setUploadingType(null);
    }
  };

  return (
    <section id={id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-900">CEA Verification Datasets</h2>
        <p className="text-sm text-gray-600 mt-1">
          Upload updated register files without redeploying code. Each upload saves the file on disk
          and re-indexes every row into MongoDB for fast agent verification.
        </p>
      </div>

      {error ? (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2 text-sm text-red-800">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      ) : null}

      {success ? (
        <div className="mb-4 p-3 rounded-lg bg-green-50 border border-green-200 flex items-start gap-2 text-sm text-green-800">
          <CheckCircle2 size={18} className="shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      ) : null}

      {loading ? (
        <div className="flex items-center justify-center py-12 text-gray-500">
          <Loader size={24} className="animate-spin mr-2" />
          Loading dataset status…
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <UploadCard
            type="cea"
            title="CEA Register"
            description="Checks (1) agent name and (2) CEA registration number at signup."
            status={datasets?.cea ?? null}
            uploading={uploadingType === "cea"}
            onUpload={handleUpload}
          />
          <UploadCard
            type="phone"
            title="CEA Phone Register"
            description="Checks (3) phone number against CEA registration number at signup."
            status={datasets?.phone ?? null}
            uploading={uploadingType === "phone"}
            onUpload={handleUpload}
          />
        </div>
      )}
    </section>
  );
}
