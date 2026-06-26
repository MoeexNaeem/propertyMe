/**
 * AgentSkeleton Component
 * Skeleton loading placeholder for agent cards
 */

export function AgentSkeleton() {
  return (
    <div className="bg-white rounded-3xl shadow-sm overflow-hidden border border-gray-100 animate-pulse">
      {/* IMAGE SKELETON */}
      <div className="relative h-80 bg-gray-200" />

      {/* INFO SKELETON */}
      <div className="p-7 space-y-4">
        {/* Name */}
        <div className="h-8 bg-gray-200 rounded-lg w-3/4 mx-auto" />

        {/* Role */}
        <div className="h-4 bg-gray-200 rounded w-2/3 mx-auto" />

        {/* Registration number */}
        <div className="h-3 bg-gray-200 rounded w-1/2 mx-auto" />

        {/* Contact info */}
        <div className="space-y-2 mt-6">
          <div className="h-3 bg-gray-200 rounded w-full" />
          <div className="h-3 bg-gray-200 rounded w-5/6 mx-auto" />
        </div>

        {/* Buttons */}
        <div className="flex gap-3 mt-6 pt-5 border-t border-gray-100">
          <div className="flex-1 h-10 bg-gray-200 rounded-xl" />
          <div className="flex-1 h-10 bg-gray-200 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function AgentSkeletonGrid() {
  return (
    <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <AgentSkeleton key={i} />
      ))}
    </div>
  );
}
