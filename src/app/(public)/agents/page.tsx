import { ReactNode } from "react";
import { AgentsClient } from "@/components/agents";

/**
 * Agents Page
 * Displays all registered real estate agents with dynamic data fetching
 * Agents data is fetched from /api/admin/agents on the client side
 */

export const metadata = {
  title: "Our Agents | Singapore Real Estate",
  description:
    "Meet our team of experienced real estate agents committed to finding you the perfect property.",
};

export default function AgentsPage(): ReactNode {
  return (
    <section className="bg-(--brand-bg) font-(--brand-font)">
      {/* HERO SECTION */}
      <div className="max-w-7xl mx-auto px-6 py-24 text-center">
        <p className="text-sm font-semibold text-(--brand-accent) tracking-widest uppercase mb-4">
          Our Team
        </p>
        <h1 className="text-5xl md:text-6xl font-bold text-(--brand-primary) mb-6">
          Meet Our Trusted Agents
        </h1>
        <p className="mt-4 text-lg text-(--brand-muted) max-w-2xl mx-auto leading-relaxed">
          Work with award-winning real estate professionals who are committed to
          finding you the perfect property.
        </p>
      </div>

      {/* AGENTS GRID - Client Component with Dynamic Data */}
      <AgentsClient />
    </section>
  );
}
