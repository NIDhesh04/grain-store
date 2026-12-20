import { useId, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Clock, MapPin, Plus } from 'lucide-react';
import {
  DELIVERY_SLOT_OPTIONS,
  stripNonDigits,
  validateAddressDraft,
  type AddressFormErrors,
  type DeliverySlotOption,
} from '../../domain/validation';
import { cn } from '../../lib/cn';
import type { Address } from '../../types/store';

export interface AddressSectionProps {
  addresses: readonly Address[];
  selectedAddressId: string;
  selectedSlotId: DeliverySlotOption['id'];
  disabled?: boolean;
  onSelectAddress: (addressId: string) => void;
  onAddAddress: (address: Omit<Address, 'id'>) => Address;
  onSelectSlot: (slotId: DeliverySlotOption['id']) => void;
}

const EMPTY_DRAFT: Omit<Address, 'id'> = {
  fullName: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  pincode: '',
  label: 'Home',
};

const ADDRESS_LABELS: readonly Address['label'][] = ['Home', 'Studio', 'Office'] as const;

export function AddressSection({
  addresses,
  selectedAddressId,
  selectedSlotId,
  disabled = false,
  onSelectAddress,
  onAddAddress,
  onSelectSlot,
}: AddressSectionProps) {
  const formIdPrefix = useId();
  const [isChanging, setIsChanging] = useState(false);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [draft, setDraft] = useState<Omit<Address, 'id'>>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<AddressFormErrors>({});

  const selectedAddress =
    addresses.find((a) => a.id === selectedAddressId) ?? addresses[0] ?? null;

  const updateField = <K extends keyof Omit<Address, 'id'>>(
    key: K,
    value: Omit<Address, 'id'>[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    if (key in errors) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleSaveAddress = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validationErrors = validateAddressDraft(draft);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const created = onAddAddress({
      ...draft,
      fullName: draft.fullName.trim(),
      phone: stripNonDigits(draft.phone),
      line1: draft.line1.trim(),
      line2: draft.line2?.trim() || undefined,
      city: draft.city.trim(),
      state: draft.state.trim(),
      pincode: stripNonDigits(draft.pincode),
    });

    onSelectAddress(created.id);
    setDraft(EMPTY_DRAFT);
    setErrors({});
    setIsAddingNew(false);
    setIsChanging(false);
  };

  return (
    <div className="space-y-4">
      {/* Step 1: Delivery Address */}
      <section
        aria-labelledby="checkout-address-heading"
        className="rounded-lg border border-[#111111]/[0.09] bg-[#FFFFFF] p-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="font-tabular flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#111111] text-[11px] font-medium text-[#FFFFFF]">
              1
            </span>
            <h2
              id="checkout-address-heading"
              className="text-[15px] font-semibold text-[#111111]"
            >
              Delivery Address
            </h2>
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setIsChanging((prev) => !prev);
              if (isChanging) {
                setIsAddingNew(false);
                setErrors({});
              }
            }}
            aria-expanded={isChanging}
            aria-controls={`${formIdPrefix}-address-panel`}
            className="min-h-[44px] rounded-md px-3 text-[13px] font-medium text-[#111111] transition-colors duration-150 hover:bg-[#F7F7F8] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isChanging ? 'Done' : 'Change'}
          </button>
        </div>

        {/* Selected Address Compact Display */}
        {!isChanging && selectedAddress && (
          <div className="mt-4 flex items-start gap-3 rounded-md border border-[#111111]/[0.07] bg-[#FAFAFA] p-4">
            <MapPin
              className="mt-0.5 h-4 w-4 shrink-0 text-[#52525B]"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1 space-y-1 text-[13.5px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-[#111111]">
                  {selectedAddress.fullName}
                </span>
                <span className="font-tabular rounded border border-[#111111]/[0.1] bg-[#FFFFFF] px-2 py-0.5 text-[10.5px] font-medium tracking-[0.06em] text-[#52525B] uppercase">
                  {selectedAddress.label}
                </span>
              </div>
              <p className="leading-relaxed text-[#52525B]">
                {selectedAddress.line1}
                {selectedAddress.line2 ? `, ${selectedAddress.line2}` : ''},{' '}
                {selectedAddress.city}, {selectedAddress.state}{' '}
                <span className="font-tabular text-[#111111]">
                  {selectedAddress.pincode}
                </span>
              </p>
              <p className="font-tabular text-[12.5px] text-[#52525B]">
                +91 {selectedAddress.phone}
              </p>
            </div>
          </div>
        )}

        {/* Expanded Saved Addresses + Add New Address Form */}
        <AnimatePresence initial={false}>
          {isChanging && (
            <motion.div
              id={`${formIdPrefix}-address-panel`}
              key="address-selector"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="mt-4 space-y-2.5">
                <div
                  role="radiogroup"
                  aria-label="Saved shipping addresses"
                  className="space-y-2.5"
                >
                  {addresses.map((addr) => {
                    const isSelected = addr.id === selectedAddress?.id;
                    return (
                      <button
                        key={addr.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        disabled={disabled}
                        onClick={() => {
                          onSelectAddress(addr.id);
                          setIsChanging(false);
                          setIsAddingNew(false);
                        }}
                        className={cn(
                          'flex w-full items-start gap-3 rounded-md border p-4 text-left transition-colors duration-150',
                          isSelected
                            ? 'border-[#111111] bg-[#FFFFFF] ring-1 ring-[#111111]/10'
                            : 'border-[#111111]/[0.09] bg-[#FFFFFF] hover:border-[#111111]/[0.24] hover:bg-[#F7F7F8]'
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                            isSelected
                              ? 'border-[#111111] bg-[#111111] text-[#FFFFFF]'
                              : 'border-[#111111]/30 bg-[#FFFFFF]'
                          )}
                        >
                          {isSelected && (
                            <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
                          )}
                        </span>

                        <div className="min-w-0 flex-1 space-y-1 text-[13px]">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[#111111]">
                              {addr.fullName}
                            </span>
                            <span className="font-tabular rounded border border-[#111111]/[0.1] bg-[#F4F4F5] px-1.5 py-0.5 text-[10px] font-medium tracking-[0.06em] text-[#52525B] uppercase">
                              {addr.label}
                            </span>
                          </div>
                          <p className="leading-relaxed text-[#52525B]">
                            {addr.line1}
                            {addr.line2 ? `, ${addr.line2}` : ''}, {addr.city},{' '}
                            {addr.state}{' '}
                            <span className="font-tabular text-[#111111]">
                              {addr.pincode}
                            </span>
                          </p>
                          <p className="font-tabular text-[12px] text-[#52525B]">
                            +91 {addr.phone}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Toggle Add New Address Form */}
                {!isAddingNew ? (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.99 }}
                    disabled={disabled}
                    onClick={() => setIsAddingNew(true)}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-dashed border-[#111111]/[0.2] bg-[#FAFAFA] px-4 text-[13px] font-medium text-[#111111] transition-colors duration-150 hover:border-[#111111]/[0.4] hover:bg-[#F7F7F8]"
                  >
                    <Plus className="h-4 w-4" strokeWidth={1.5} />
                    <span>Add New Address</span>
                  </motion.button>
                ) : (
                  <form
                    onSubmit={handleSaveAddress}
                    noValidate
                    className="mt-3 space-y-4 rounded-md border border-[#111111]/[0.12] bg-[#FAFAFA] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-[13.5px] font-semibold text-[#111111]">
                        New Shipping Address
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddingNew(false);
                          setErrors({});
                        }}
                        className="min-h-[44px] rounded px-2.5 text-[12px] font-medium text-[#52525B] hover:text-[#111111]"
                      >
                        Cancel
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      {/* Full Name */}
                      <div>
                        <label
                          htmlFor={`${formIdPrefix}-name`}
                          className="mb-1.5 block text-[12px] font-medium text-[#111111]"
                        >
                          Full Name
                        </label>
                        <input
                          id={`${formIdPrefix}-name`}
                          type="text"
                          value={draft.fullName}
                          onChange={(e) => updateField('fullName', e.target.value)}
                          placeholder="e.g. Meera Krishnan"
                          aria-invalid={Boolean(errors.fullName)}
                          aria-describedby={
                            errors.fullName ? `${formIdPrefix}-name-err` : undefined
                          }
                          className={cn(
                            'h-11 w-full rounded-md border bg-[#FFFFFF] px-3 text-[13.5px] text-[#111111] placeholder:text-[#52525B]/60',
                            errors.fullName
                              ? 'border-[#B91C1C]'
                              : 'border-[#111111]/[0.14] focus:border-[#111111]'
                          )}
                        />
                        {errors.fullName && (
                          <p
                            id={`${formIdPrefix}-name-err`}
                            role="alert"
                            className="mt-1 text-[12px] text-[#B91C1C]"
                          >
                            {errors.fullName}
                          </p>
                        )}
                      </div>

                      {/* 10-Digit Mobile */}
                      <div>
                        <label
                          htmlFor={`${formIdPrefix}-phone`}
                          className="mb-1.5 block text-[12px] font-medium text-[#111111]"
                        >
                          Mobile Number (10-digit)
                        </label>
                        <input
                          id={`${formIdPrefix}-phone`}
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          value={draft.phone}
                          onChange={(e) =>
                            updateField(
                              'phone',
                              stripNonDigits(e.target.value).slice(0, 10)
                            )
                          }
                          placeholder="98XXXXXXXX"
                          aria-invalid={Boolean(errors.phone)}
                          aria-describedby={
                            errors.phone ? `${formIdPrefix}-phone-err` : undefined
                          }
                          className={cn(
                            'font-tabular h-11 w-full rounded-md border bg-[#FFFFFF] px-3 text-[13.5px] text-[#111111] placeholder:font-sans placeholder:text-[#52525B]/60',
                            errors.phone
                              ? 'border-[#B91C1C]'
                              : 'border-[#111111]/[0.14] focus:border-[#111111]'
                          )}
                        />
                        {errors.phone && (
                          <p
                            id={`${formIdPrefix}-phone-err`}
                            role="alert"
                            className="mt-1 text-[12px] text-[#B91C1C]"
                          >
                            {errors.phone}
                          </p>
                        )}
                      </div>

                      {/* Address Line 1 */}
                      <div className="sm:col-span-2">
                        <label
                          htmlFor={`${formIdPrefix}-line1`}
                          className="mb-1.5 block text-[12px] font-medium text-[#111111]"
                        >
                          Address Line 1
                        </label>
                        <input
                          id={`${formIdPrefix}-line1`}
                          type="text"
                          value={draft.line1}
                          onChange={(e) => updateField('line1', e.target.value)}
                          placeholder="Flat / House no., Building, Street"
                          aria-invalid={Boolean(errors.line1)}
                          aria-describedby={
                            errors.line1 ? `${formIdPrefix}-line1-err` : undefined
                          }
                          className={cn(
                            'h-11 w-full rounded-md border bg-[#FFFFFF] px-3 text-[13.5px] text-[#111111] placeholder:text-[#52525B]/60',
                            errors.line1
                              ? 'border-[#B91C1C]'
                              : 'border-[#111111]/[0.14] focus:border-[#111111]'
                          )}
                        />
                        {errors.line1 && (
                          <p
                            id={`${formIdPrefix}-line1-err`}
                            role="alert"
                            className="mt-1 text-[12px] text-[#B91C1C]"
                          >
                            {errors.line1}
                          </p>
                        )}
                      </div>

                      {/* Address Line 2 (Optional) */}
                      <div className="sm:col-span-2">
                        <label
                          htmlFor={`${formIdPrefix}-line2`}
                          className="mb-1.5 block text-[12px] font-medium text-[#111111]"
                        >
                          Address Line 2{' '}
                          <span className="font-normal text-[#52525B]">
                            (Optional)
                          </span>
                        </label>
                        <input
                          id={`${formIdPrefix}-line2`}
                          type="text"
                          value={draft.line2 ?? ''}
                          onChange={(e) => updateField('line2', e.target.value)}
                          placeholder="Landmark, Area, Locality"
                          className="h-11 w-full rounded-md border border-[#111111]/[0.14] bg-[#FFFFFF] px-3 text-[13.5px] text-[#111111] placeholder:text-[#52525B]/60 focus:border-[#111111]"
                        />
                      </div>

                      {/* City */}
                      <div>
                        <label
                          htmlFor={`${formIdPrefix}-city`}
                          className="mb-1.5 block text-[12px] font-medium text-[#111111]"
                        >
                          City
                        </label>
                        <input
                          id={`${formIdPrefix}-city`}
                          type="text"
                          value={draft.city}
                          onChange={(e) => updateField('city', e.target.value)}
                          placeholder="Bengaluru"
                          aria-invalid={Boolean(errors.city)}
                          aria-describedby={
                            errors.city ? `${formIdPrefix}-city-err` : undefined
                          }
                          className={cn(
                            'h-11 w-full rounded-md border bg-[#FFFFFF] px-3 text-[13.5px] text-[#111111] placeholder:text-[#52525B]/60',
                            errors.city
                              ? 'border-[#B91C1C]'
                              : 'border-[#111111]/[0.14] focus:border-[#111111]'
                          )}
                        />
                        {errors.city && (
                          <p
                            id={`${formIdPrefix}-city-err`}
                            role="alert"
                            className="mt-1 text-[12px] text-[#B91C1C]"
                          >
                            {errors.city}
                          </p>
                        )}
                      </div>

                      {/* State */}
                      <div>
                        <label
                          htmlFor={`${formIdPrefix}-state`}
                          className="mb-1.5 block text-[12px] font-medium text-[#111111]"
                        >
                          State
                        </label>
                        <input
                          id={`${formIdPrefix}-state`}
                          type="text"
                          value={draft.state}
                          onChange={(e) => updateField('state', e.target.value)}
                          placeholder="Karnataka"
                          aria-invalid={Boolean(errors.state)}
                          aria-describedby={
                            errors.state ? `${formIdPrefix}-state-err` : undefined
                          }
                          className={cn(
                            'h-11 w-full rounded-md border bg-[#FFFFFF] px-3 text-[13.5px] text-[#111111] placeholder:text-[#52525B]/60',
                            errors.state
                              ? 'border-[#B91C1C]'
                              : 'border-[#111111]/[0.14] focus:border-[#111111]'
                          )}
                        />
                        {errors.state && (
                          <p
                            id={`${formIdPrefix}-state-err`}
                            role="alert"
                            className="mt-1 text-[12px] text-[#B91C1C]"
                          >
                            {errors.state}
                          </p>
                        )}
                      </div>

                      {/* 6-digit PIN */}
                      <div>
                        <label
                          htmlFor={`${formIdPrefix}-pin`}
                          className="mb-1.5 block text-[12px] font-medium text-[#111111]"
                        >
                          PIN Code
                        </label>
                        <input
                          id={`${formIdPrefix}-pin`}
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={draft.pincode}
                          onChange={(e) =>
                            updateField(
                              'pincode',
                              stripNonDigits(e.target.value).slice(0, 6)
                            )
                          }
                          placeholder="560038"
                          aria-invalid={Boolean(errors.pincode)}
                          aria-describedby={
                            errors.pincode ? `${formIdPrefix}-pin-err` : undefined
                          }
                          className={cn(
                            'font-tabular h-11 w-full rounded-md border bg-[#FFFFFF] px-3 text-[13.5px] text-[#111111] placeholder:font-sans placeholder:text-[#52525B]/60',
                            errors.pincode
                              ? 'border-[#B91C1C]'
                              : 'border-[#111111]/[0.14] focus:border-[#111111]'
                          )}
                        />
                        {errors.pincode && (
                          <p
                            id={`${formIdPrefix}-pin-err`}
                            role="alert"
                            className="mt-1 text-[12px] text-[#B91C1C]"
                          >
                            {errors.pincode}
                          </p>
                        )}
                      </div>

                      {/* Address Label Selector */}
                      <div>
                        <span className="mb-1.5 block text-[12px] font-medium text-[#111111]">
                          Address Type
                        </span>
                        <div
                          className="flex gap-2"
                          role="group"
                          aria-label="Address type"
                        >
                          {ADDRESS_LABELS.map((lbl) => {
                            const active = draft.label === lbl;
                            return (
                              <button
                                key={lbl}
                                type="button"
                                aria-pressed={active}
                                onClick={() => updateField('label', lbl)}
                                className={cn(
                                  'min-h-[44px] flex-1 rounded-md border text-[12.5px] font-medium transition-colors duration-150',
                                  active
                                    ? 'border-[#111111] bg-[#111111] text-[#FFFFFF]'
                                    : 'border-[#111111]/[0.12] bg-[#FFFFFF] text-[#52525B] hover:border-[#111111]/[0.28] hover:text-[#111111]'
                                )}
                              >
                                {lbl}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end pt-1">
                      <motion.button
                        type="submit"
                        whileTap={{ scale: 0.98 }}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#111111] px-5 text-[13px] font-medium text-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors duration-150 hover:bg-[#262626]"
                      >
                        Save &amp; Deliver Here
                      </motion.button>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Step 2: Delivery Window Preference */}
      <section
        aria-labelledby="checkout-slot-heading"
        className="rounded-lg border border-[#111111]/[0.09] bg-[#FFFFFF] p-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="font-tabular flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#111111] text-[11px] font-medium text-[#FFFFFF]">
              2
            </span>
            <h2
              id="checkout-slot-heading"
              className="text-[15px] font-semibold text-[#111111]"
            >
              Delivery Slot
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[12px] text-[#52525B]">
            <Clock
              className="h-3.5 w-3.5"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <span>No extra fee</span>
          </span>
        </div>

        <div
          role="radiogroup"
          aria-label="Delivery window preference"
          className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3"
        >
          {DELIVERY_SLOT_OPTIONS.map((slot) => {
            const isSelected = slot.id === selectedSlotId;
            return (
              <motion.button
                key={slot.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={disabled}
                whileTap={disabled ? undefined : { scale: 0.98 }}
                onClick={() => onSelectSlot(slot.id)}
                className={cn(
                  'flex min-h-[60px] flex-col items-start justify-center rounded-md border px-3.5 py-2.5 text-left transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50',
                  isSelected
                    ? 'border-[#111111] bg-[#FFFFFF] ring-1 ring-[#111111]/10'
                    : 'border-[#111111]/[0.09] bg-[#FFFFFF] hover:border-[#111111]/[0.24] hover:bg-[#F7F7F8]'
                )}
              >
                <span className="text-[13px] font-medium text-[#111111]">
                  {slot.title}
                </span>
                <span className="font-tabular mt-0.5 text-[11.5px] text-[#52525B]">
                  {slot.subtitle}
                </span>
              </motion.button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
