import { MapPin } from 'lucide-react';
import { formatInr } from '../../domain/currency';
import { formatIstDateTime } from '../../domain/validation';
import type { OrderSnapshot } from '../../types/store';
import { PriceBreakdown } from '../ui/PriceBreakdown';

export interface ReceiptCardProps {
  snapshot: OrderSnapshot;
}

export function ReceiptCard({ snapshot }: ReceiptCardProps) {
  const { address, breakdown, items, appliedCouponCode } = snapshot;

  return (
    <article
      aria-label={`Order receipt ${snapshot.orderId}`}
      className="mx-auto w-full max-w-2xl overflow-hidden rounded-lg border border-[#111111]/[0.1] bg-[#FFFFFF]"
    >
      {/* Top Archival Perforated Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#111111]/[0.16] bg-[#FAFAFA] px-5 py-3.5 sm:px-6">
        <div className="flex items-baseline gap-2.5">
          <span className="font-serif text-[20px] leading-none tracking-[-0.02em] text-[#111111]">
            GRAIN
          </span>
          <span className="font-tabular text-[10.5px] tracking-[0.12em] text-[#52525B] uppercase">
            Dispatch Receipt
          </span>
        </div>
        <span className="font-tabular text-[11px] font-medium tracking-[0.06em] text-[#15803D] uppercase">
          Payment Verified
        </span>
      </div>

      {/* Metadata Grid (Tabular Monospace) */}
      <div className="grid grid-cols-1 gap-4 border-b border-[#111111]/[0.08] px-5 py-5 sm:grid-cols-2 sm:px-6">
        <div>
          <p className="text-[11px] font-medium tracking-[0.08em] text-[#52525B] uppercase">
            Order ID
          </p>
          <p className="font-tabular mt-1 text-[14px] font-semibold text-[#111111]">
            {snapshot.orderId}
          </p>
        </div>

        <div>
          <p className="text-[11px] font-medium tracking-[0.08em] text-[#52525B] uppercase">
            Date &amp; Time
          </p>
          <p className="font-tabular mt-1 text-[13px] text-[#111111]">
            {formatIstDateTime(snapshot.createdAtIso)}
          </p>
        </div>

        <div>
          <p className="text-[11px] font-medium tracking-[0.08em] text-[#52525B] uppercase">
            Payment Method
          </p>
          <p className="font-tabular mt-1 text-[13px] text-[#111111]">
            {snapshot.paymentMethodSummary}
          </p>
        </div>

        <div>
          <p className="text-[11px] font-medium tracking-[0.08em] text-[#52525B] uppercase">
            Amount Paid
          </p>
          <p className="font-tabular mt-1 text-[14px] font-semibold text-[#111111]">
            {formatInr(breakdown.amountPayable)}
          </p>
        </div>

        <div className="rounded-md border border-[#111111]/[0.07] bg-[#FAFAFA] px-3.5 py-2.5 sm:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11.5px] font-medium tracking-[0.06em] text-[#52525B] uppercase">
              Estimated Delivery
            </span>
            <span className="font-tabular text-[13px] font-semibold text-[#111111]">
              {snapshot.estimatedDeliveryDate}
            </span>
          </div>
        </div>
      </div>

      {/* Shipping Destination */}
      <div className="border-b border-[#111111]/[0.08] px-5 py-4 sm:px-6">
        <p className="mb-2 text-[11px] font-medium tracking-[0.08em] text-[#52525B] uppercase">
          Shipping To
        </p>
        <div className="flex items-start gap-2.5 text-[13.5px]">
          <MapPin
            className="mt-0.5 h-4 w-4 shrink-0 text-[#52525B]"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#111111]">
                {address.fullName}
              </span>
              <span className="font-tabular rounded border border-[#111111]/[0.1] bg-[#F4F4F5] px-1.5 py-0.5 text-[10px] font-medium tracking-[0.06em] text-[#52525B] uppercase">
                {address.label}
              </span>
            </div>
            <p className="leading-relaxed text-[#52525B]">
              {address.line1}
              {address.line2 ? `, ${address.line2}` : ''}, {address.city},{' '}
              {address.state}{' '}
              <span className="font-tabular text-[#111111]">
                {address.pincode}
              </span>
            </p>
            <p className="font-tabular text-[12.5px] text-[#52525B]">
              +91 {address.phone}
            </p>
          </div>
        </div>
      </div>

      {/* Ordered Items Summary */}
      <div className="border-b border-[#111111]/[0.08] px-5 py-4 sm:px-6">
        <p className="mb-3 text-[11px] font-medium tracking-[0.08em] text-[#52525B] uppercase">
          Items Ordered ({breakdown.itemCount})
        </p>
        <ul className="divide-y divide-[#111111]/[0.07]">
          {items.map((item) => (
            <li
              key={`${item.productId}::${item.variantId}`}
              className="flex items-center gap-3.5 py-3 first:pt-0 last:pb-0"
            >
              <div className="h-14 w-11 shrink-0 overflow-hidden rounded border border-[#111111]/[0.08] bg-[#F4F4F5]">
                <img
                  src={item.image}
                  alt={`${item.brand} ${item.name}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium tracking-[0.08em] text-[#52525B] uppercase">
                  {item.brand}
                </p>
                <p className="truncate text-[13.5px] font-medium text-[#111111]">
                  {item.name}
                </p>
                <p className="font-tabular mt-0.5 text-[11.5px] text-[#52525B]">
                  {item.variantLabel} · Qty {item.quantity}
                </p>
              </div>

              <span className="font-tabular shrink-0 text-[13.5px] font-medium text-[#111111]">
                {formatInr(item.unitPrice * item.quantity)}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Final Price Breakdown & Total Savings */}
      <div className="px-5 py-5 sm:px-6">
        <PriceBreakdown
          breakdown={breakdown}
          appliedCouponCode={appliedCouponCode}
        />
      </div>
    </article>
  );
}
