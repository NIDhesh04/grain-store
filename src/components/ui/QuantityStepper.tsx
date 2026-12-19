import { motion } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';
import { cn } from '../../lib/cn';

const DEFAULT_MIN_QTY = 1;
const DEFAULT_MAX_QTY = 10;

export interface QuantityStepperProps {
  quantity: number;
  min?: number;
  max?: number;
  itemLabel: string;
  onDecrement: () => void;
  onIncrement: () => void;
  className?: string;
}

export function QuantityStepper({
  quantity,
  min = DEFAULT_MIN_QTY,
  max = DEFAULT_MAX_QTY,
  itemLabel,
  onDecrement,
  onIncrement,
  className,
}: QuantityStepperProps) {
  const isMin = quantity <= min;
  const isMax = quantity >= max;

  return (
    <div
      role="group"
      aria-label={`Quantity for ${itemLabel}`}
      className={cn(
        'inline-flex h-11 shrink-0 items-center rounded-lg border border-[#111111]/[0.09] bg-[#EFECE4] p-0.5',
        className
      )}
    >
      <motion.button
        type="button"
        whileTap={isMin ? undefined : { scale: 0.94 }}
        disabled={isMin}
        onClick={onDecrement}
        aria-label={`Decrease quantity of ${itemLabel}`}
        className="-my-0.5 -ml-0.5 inline-flex h-11 w-11 items-center justify-center rounded-l-lg text-[#111111] transition-colors duration-150 hover:bg-[#FFFFFF] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
      >
        <Minus className="h-3.5 w-3.5" strokeWidth={1.5} />
      </motion.button>

      <motion.span
        key={quantity}
        initial={{ scale: 0.88, opacity: 0.6 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
        aria-live="polite"
        className="font-tabular flex min-w-[30px] items-center justify-center text-[13px] font-medium text-[#111111] select-none"
      >
        {quantity}
      </motion.span>

      <motion.button
        type="button"
        whileTap={isMax ? undefined : { scale: 0.94 }}
        disabled={isMax}
        onClick={onIncrement}
        aria-label={`Increase quantity of ${itemLabel}`}
        className="-my-0.5 -mr-0.5 inline-flex h-11 w-11 items-center justify-center rounded-r-lg text-[#111111] transition-colors duration-150 hover:bg-[#FFFFFF] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
      >
        <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
      </motion.button>
    </div>
  );
}
