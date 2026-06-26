"use client";

import { useState, FC, ReactNode } from "react";
import { Link2, Loader, CheckCircle2 } from "lucide-react";

interface CobrokeShareLinkButtonProps {
  propertyId: string;
  disabled?: boolean;
  className?: string;
  onSuccess?: (shareUrl: string) => void;
}

export const CobrokeShareLinkButton: FC<CobrokeShareLinkButtonProps> = ({
  propertyId,
  disabled = false,
  className = "",
  onSuccess,
}): ReactNode => {
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hideListingAgent, setHideListingAgent] = useState(true);

  const generateAndCopy = async (): Promise<void> => {
    if (disabled || loading) return;
    setLoading(true);
    setError(null);
    setCopied(false);

    try {
      const res = await fetch(`/api/agent/properties/${propertyId}/share-link`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hideListingAgent }),
      });
      const data = (await res.json().catch((): Record<string, unknown> => ({}))) as {
        shareUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.shareUrl) {
        setError(data.error ?? "Could not create share link");
        return;
      }

      await navigator.clipboard.writeText(data.shareUrl);
      setCopied(true);
      onSuccess?.(data.shareUrl);
      setTimeout((): void => setCopied(false), 3000);
    } catch {
      setError("Could not copy link");
    } finally {
      setLoading(false);
    }
  };

  const label = loading
    ? "Generating..."
    : copied
      ? "Link copied!"
      : "Copy co-broke share link";

  return (
    <div className={className}>
      <label className="flex items-start gap-2 text-sm text-gray-800 mb-3 cursor-pointer">
        <input
          type="checkbox"
          checked={hideListingAgent}
          onChange={(e): void => setHideListingAgent(e.target.checked)}
          disabled={disabled || loading}
          className="w-4 h-4 accent-red-600 mt-0.5 shrink-0"
        />
        <span>
          Hide listing agent&apos;s details on the shared link
          <span className="block text-xs text-gray-500 mt-0.5 font-normal">
            Recommended when recommending another agent&apos;s co-broke listing to your buyer.
          </span>
        </span>
      </label>
      <button
        type="button"
        disabled={disabled || loading}
        onClick={(): void => {
          void generateAndCopy();
        }}
        className="w-full inline-flex items-center justify-center gap-2 border-2 border-blue-600 text-blue-700 hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed font-semibold py-3 px-4 rounded-lg transition-colors text-sm"
      >
        {loading ? (
          <Loader size={16} className="animate-spin" />
        ) : copied ? (
          <CheckCircle2 size={16} className="text-green-600" />
        ) : (
          <Link2 size={16} />
        )}
        {label}
      </button>
      {error ? <p className="text-xs text-red-600 mt-2">{error}</p> : null}
    </div>
  );
};
