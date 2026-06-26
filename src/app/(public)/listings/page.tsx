import { Suspense, ReactNode } from "react";
import ListingsClient from "@/components/ListingsClient";

/** Avoid caching a shell that might disagree with client auth-dependent UI. */
export const dynamic = "force-dynamic";

// ============ COMPONENT ============

export default function ListingsPage(): ReactNode {
  return (
    <Suspense fallback={<div className="p-10">Loading listings...</div>}>
      <ListingsClient />
    </Suspense>
  );
}
