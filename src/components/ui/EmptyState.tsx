import { motion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';

export interface EmptyStateProps {
  searchQuery: string;
  wishlistOnly?: boolean;
  onClearFilters: () => void;
}

export function EmptyState({
  searchQuery,
  wishlistOnly = false,
  onClearFilters,
}: EmptyStateProps) {
  const trimmed = searchQuery.trim();

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col items-center justify-center rounded-lg border border-[#111111]/[0.09] bg-[#FFFFFF] px-6 py-16 text-center sm:py-20"
    >
      {/* Minimalist 35mm Blank Film Frame Illustration */}
      <svg
        width="76"
        height="52"
        viewBox="0 0 76 52"
        fill="none"
        aria-hidden="true"
        className="mb-5 text-[#5C5A55]"
      >
        <rect
          x="1"
          y="1"
          width="74"
          height="50"
          rx="4"
          fill="#EFECE4"
          stroke="currentColor"
          strokeWidth="1.25"
        />
        {[8, 21, 34, 47, 60].map((x) => (
          <g key={x}>
            <rect
              x={x}
              y="6"
              width="7"
              height="4.5"
              rx="1"
              fill="#F7F5F0"
              stroke="currentColor"
              strokeOpacity="0.45"
            />
            <rect
              x={x}
              y="41.5"
              width="7"
              height="4.5"
              rx="1"
              fill="#F7F5F0"
              stroke="currentColor"
              strokeOpacity="0.45"
            />
          </g>
        ))}
        <rect
          x="14"
          y="15"
          width="48"
          height="22"
          rx="1.5"
          stroke="currentColor"
          strokeOpacity="0.4"
          strokeDasharray="3 3"
        />
        <text
          x="38"
          y="29"
          textAnchor="middle"
          fill="#5C5A55"
          fontFamily="ui-monospace, monospace"
          fontSize="8.5"
          letterSpacing="1"
        >
          00 EXP
        </text>
      </svg>

      <h2 className="font-serif text-[28px] leading-tight tracking-[-0.02em] text-[#111111] text-balance sm:text-[32px]">
        {wishlistOnly
          ? 'No saved items match these filters.'
          : 'No matching stock in this drawer.'}
      </h2>

      <p className="mt-2 max-w-md text-[14px] leading-relaxed text-[#5C5A55]">
        {trimmed.length > 0
          ? `We couldn't find any film, camera, or lab tool matching “${trimmed}” with your current filters.`
          : wishlistOnly
            ? 'Tap the heart icon on any film roll, camera, or darkroom essential to build your saved shortlist.'
            : 'Try widening your price bracket or switching back to the full catalog.'}
      </p>

      <motion.button
        type="button"
        whileTap={{ scale: 0.98 }}
        onClick={onClearFilters}
        className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#111111] px-5 text-[13px] font-medium text-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors duration-150 hover:bg-[#262626]"
      >
        <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
        Clear all filters
      </motion.button>
    </motion.div>
  );
}
