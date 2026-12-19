export function SkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="flex h-full flex-col overflow-hidden rounded-lg border border-[#111111]/[0.09] bg-[#FFFFFF]"
    >
      {/* Matches exact 4:5 image frame geometry */}
      <div className="archival-shimmer aspect-[4/5] w-full" />

      {/* Matches exact 3-row footer spacing */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="archival-shimmer h-3 w-16 rounded" />
          <div className="archival-shimmer h-3 w-12 rounded" />
        </div>

        <div className="mt-2 space-y-1.5">
          <div className="archival-shimmer h-4 w-4/5 rounded" />
          <div className="archival-shimmer h-4 w-1/2 rounded" />
        </div>

        <div className="mt-4 flex items-end justify-between gap-2 border-t border-[#111111]/[0.07] pt-3.5">
          <div className="space-y-1.5">
            <div className="archival-shimmer h-4 w-24 rounded" />
            <div className="archival-shimmer h-3 w-16 rounded" />
          </div>
          <div className="archival-shimmer h-10 w-20 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
