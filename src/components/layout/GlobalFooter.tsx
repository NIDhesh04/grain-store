import { cn } from '../../lib/cn';

export interface GlobalFooterProps {
  className?: string;
}

export function GlobalFooter({ className }: GlobalFooterProps) {
  return (
    <footer
      className={cn(
        'mt-16 w-full border-t border-[#111111]/[0.09] bg-[#F7F5F0]',
        className
      )}
    >
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <div className="flex items-baseline gap-3">
              <span className="font-serif text-[24px] leading-none tracking-[-0.02em] text-[#111111]">
                GRAIN
              </span>
              <span className="font-tabular text-[11px] tracking-[0.08em] text-[#5C5A55]">
                ANALOG SUPPLY · INDIA
              </span>
            </div>
            <p className="text-[13px] leading-relaxed text-[#5C5A55]">
              Dispatched from Jaipur · Free delivery above ₹999
            </p>
          </div>

          <div className="flex flex-col gap-1.5 text-[13px] text-[#5C5A55] sm:items-end">
            <p className="font-tabular text-[11px] tracking-[0.06em] text-[#5C5A55]">
              COLD-STORED EMULSION · 6-MONTH CLA WARRANTY
            </p>
            <p className="text-[13px] font-medium text-[#111111]">
              Made with ❤️ by Nidhesh Soni
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
