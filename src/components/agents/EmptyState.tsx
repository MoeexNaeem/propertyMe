/**
 * EmptyState Component
 * Displays when no agents are available
 */

export default function EmptyState() {
  return (
    <div className="max-w-2xl mx-auto px-6 py-20 text-center">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-6">
        <svg
          className="w-8 h-8 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M17 20h5v-2a3 3 0 00-5.856-1.487M15 10a3 3 0 11-6 0 3 3 0 016 0zM6 20a7 7 0 1114 0v-2H6v2z"
          />
        </svg>
      </div>

      <h2 className="text-3xl font-bold text-(--brand-primary) mb-2">
        No Agents Available
      </h2>

      <p className="text-(--brand-muted) mb-6">
        We're currently recruiting our team of expert real estate agents. Check back soon!
      </p>

      <div className="inline-block bg-gray-50 rounded-lg px-6 py-3 border border-gray-200">
        <p className="text-sm text-(--brand-muted)">
          Interested in joining our team?{" "}
          <a
            href="/contact"
            className="text-(--brand-accent) hover:underline font-semibold"
          >
            Get in touch
          </a>
        </p>
      </div>
    </div>
  );
}
