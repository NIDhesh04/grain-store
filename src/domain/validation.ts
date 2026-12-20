import type { Address, CardNetwork } from '../types/store';

export interface DeliverySlotOption {
  id: 'standard' | 'morning' | 'evening';
  title: string;
  subtitle: string;
}

export const DELIVERY_SLOT_OPTIONS: readonly DeliverySlotOption[] = [
  {
    id: 'standard',
    title: 'Standard Dispatch',
    subtitle: '3–5 business days',
  },
  {
    id: 'morning',
    title: 'Morning Window',
    subtitle: '9:00 AM – 1:00 PM',
  },
  {
    id: 'evening',
    title: 'Evening Window',
    subtitle: '5:00 PM – 9:00 PM',
  },
] as const;

export type AddressFormErrors = Partial<
  Record<'fullName' | 'phone' | 'line1' | 'city' | 'state' | 'pincode', string>
>;

export const UPI_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;
export const UPI_QUICK_APPS = ['Google Pay', 'PhonePe', 'Paytm'] as const;
export type UpiQuickApp = (typeof UPI_QUICK_APPS)[number];

export const SAVED_MOCK_CARD = {
  label: 'Visa •••• 4242',
  expiry: '08/28',
  network: 'VISA' as const,
};

export const FAIL_UPI_ID = 'fail@upi';
export const FAIL_UPI_ERROR_MESSAGE =
  'Payment declined by bank for fail@upi. Check your UPI app or try another method.';

export const COD_MAX_EXCLUSIVE = 5000;
export const COD_UNAVAILABLE_REASON = 'Unavailable for orders of ₹5,000 or more';

export interface CardFormInput {
  number: string;
  expiry: string;
  cvv: string;
  name: string;
}

export interface CardValidationResult {
  valid: boolean;
  network: CardNetwork;
  errors: Partial<Record<keyof CardFormInput, string>>;
}

export interface CodStatus {
  eligible: boolean;
  reason?: string;
}

/**
 * Strips all non-digit characters from a string.
 */
export function stripNonDigits(value: string): string {
  return value.replace(/\D/g, '');
}

/**
 * Validates a UPI VPA handle against ARCHITECTURE.md Section 5.4.
 */
export function isValidUpiId(upiId: string): boolean {
  return UPI_REGEX.test(upiId.trim());
}

/**
 * Detects the deterministic mock failure hook (`fail@upi`, case-insensitive).
 */
export function isFailUpi(upiId: string): boolean {
  return upiId.trim().toLowerCase() === FAIL_UPI_ID;
}

/**
 * Returns true if either a quick-pick UPI app is selected or a valid UPI ID is entered.
 */
export function isValidUpiPayment(selectedApp: string | null | undefined, upiId: string): boolean {
  if (selectedApp && selectedApp.trim().length > 0) {
    return true;
  }
  return isValidUpiId(upiId);
}

/**
 * Formats card input as XXXX XXXX XXXX XXXX, stripping non-digits and capping at 16 digits.
 */
export function formatCardNumber(raw: string): string {
  const digits = stripNonDigits(raw).slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

/**
 * Live BIN network detection per ARCHITECTURE.md Section 5.4:
 * - VISA: starts with 4
 * - MASTERCARD: 51-55 or 2221-2720
 * - RUPAY: 60, 6521, 6522, 81, 82, 508
 */
export function detectCardNetwork(rawNumber: string): CardNetwork {
  const digits = stripNonDigits(rawNumber);
  if (digits.length === 0) {
    return 'UNKNOWN';
  }

  if (digits.startsWith('4')) {
    return 'VISA';
  }

  // RuPay prefixes (checked cleanly against 2-, 3-, and 4-digit BINs)
  if (
    digits.startsWith('60') ||
    digits.startsWith('6521') ||
    digits.startsWith('6522') ||
    digits.startsWith('81') ||
    digits.startsWith('82') ||
    digits.startsWith('508')
  ) {
    return 'RUPAY';
  }

  // Mastercard: 51-55
  if (digits.length >= 2) {
    const prefix2 = Number(digits.slice(0, 2));
    if (prefix2 >= 51 && prefix2 <= 55) {
      return 'MASTERCARD';
    }
  }

  // Mastercard: 2221-2720
  if (digits.length >= 4) {
    const prefix4 = Number(digits.slice(0, 4));
    if (prefix4 >= 2221 && prefix4 <= 2720) {
      return 'MASTERCARD';
    }
  }

  return 'UNKNOWN';
}

/**
 * Standard Luhn checksum validation on stripped numeric digits.
 * Rejects empty or all-zero strings.
 */
export function isValidLuhn(rawNumber: string): boolean {
  const digits = stripNonDigits(rawNumber);
  if (digits.length === 0 || /^0+$/.test(digits)) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

/**
 * Validates a 16-digit card number with Luhn checksum.
 */
export function isValidCardNumber(rawNumber: string): boolean {
  const digits = stripNonDigits(rawNumber);
  return digits.length === 16 && isValidLuhn(digits);
}

/**
 * Auto-formats raw expiry input into MM/YY (max 4 digits).
 */
export function formatCardExpiry(raw: string): string {
  const digits = stripNonDigits(raw).slice(0, 4);
  if (digits.length <= 2) {
    return digits;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

/**
 * Validates MM/YY format, month 01-12, and ensures the card is not expired relative to referenceDate.
 * Rule: (year > currentYear) || (year === currentYear && month >= currentMonth).
 */
export function isValidCardExpiry(expiry: string, referenceDate: Date = new Date()): boolean {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry.trim());
  if (!match) {
    return false;
  }

  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  const currentYear = referenceDate.getFullYear();
  const currentMonth = referenceDate.getMonth() + 1;

  return year > currentYear || (year === currentYear && month >= currentMonth);
}

/**
 * Validates a 3-digit numeric CVV.
 */
export function isValidCvv(cvv: string): boolean {
  return /^\d{3}$/.test(cvv.trim());
}

/**
 * Validates cardholder name (trimmed length >= 2).
 */
export function isValidCardholderName(name: string): boolean {
  return name.trim().length >= 2;
}

/**
 * Returns a safe masked card summary for OrderSnapshot (never exposes full number or CVV).
 */
export function formatMaskedCardSummary(rawNumber: string): string {
  const digits = stripNonDigits(rawNumber);
  const last4 = digits.slice(-4).padStart(4, '•');
  const network = detectCardNetwork(digits);
  const labelMap: Record<CardNetwork, string> = {
    VISA: 'Visa',
    MASTERCARD: 'Mastercard',
    RUPAY: 'RuPay',
    UNKNOWN: 'Card',
  };
  return `${labelMap[network]} •••• ${last4}`;
}

/**
 * Validates all card fields together and returns field-level errors + detected network.
 */
export function validateCardForm(
  input: CardFormInput,
  referenceDate: Date = new Date()
): CardValidationResult {
  const errors: Partial<Record<keyof CardFormInput, string>> = {};
  const network = detectCardNetwork(input.number);

  if (!isValidCardNumber(input.number)) {
    errors.number = 'Enter a valid 16-digit card number';
  }

  if (!isValidCardExpiry(input.expiry, referenceDate)) {
    errors.expiry = 'Enter a valid future expiry (MM/YY)';
  }

  if (!isValidCvv(input.cvv)) {
    errors.cvv = 'Enter a 3-digit CVV';
  }

  if (!isValidCardholderName(input.name)) {
    errors.name = 'Enter cardholder name (at least 2 characters)';
  }

  return {
    valid: Object.keys(errors).length === 0,
    network,
    errors,
  };
}

/**
 * Validates Net Banking selection against optional allowed bank IDs.
 */
export function isValidNetBankingSelection(
  bankId: string | null | undefined,
  allowedBankIds?: readonly string[]
): boolean {
  if (!bankId || bankId.trim().length === 0) {
    return false;
  }
  if (!allowedBankIds) {
    return true;
  }
  return allowedBankIds.includes(bankId.trim());
}

/**
 * Cash on Delivery eligibility: strictly allowed only when amountPayable < ₹5,000 (and > ₹0).
 */
export function isCodEligible(amountPayable: number): boolean {
  return Number.isFinite(amountPayable) && amountPayable > 0 && amountPayable < COD_MAX_EXCLUSIVE;
}

/**
 * Returns COD eligibility along with the user-facing disabled explanation at >= ₹5,000.
 */
export function getCodStatus(amountPayable: number): CodStatus {
  if (isCodEligible(amountPayable)) {
    return { eligible: true };
  }
  if (amountPayable >= COD_MAX_EXCLUSIVE) {
    return { eligible: false, reason: COD_UNAVAILABLE_REASON };
  }
  return { eligible: false, reason: 'Add items to your bag to use Cash on Delivery' };
}

/**
 * Validates a 10-digit Indian mobile number (starts with 6-9).
 */
export function isValidIndianPhone(phone: string): boolean {
  return /^[6-9]\d{9}$/.test(phone.trim());
}

/**
 * Validates a 6-digit Indian postal PIN code (cannot start with 0).
 */
export function isValidIndianPincode(pincode: string): boolean {
  return /^[1-9]\d{5}$/.test(pincode.trim());
}

/**
 * Validates a new Indian shipping address draft before saving to store.
 */
export function validateAddressDraft(
  draft: Omit<Address, 'id'>
): AddressFormErrors {
  const errors: AddressFormErrors = {};

  if (draft.fullName.trim().length < 2) {
    errors.fullName = 'Enter recipient full name (at least 2 characters)';
  }

  if (!isValidIndianPhone(stripNonDigits(draft.phone))) {
    errors.phone = 'Enter a valid 10-digit Indian mobile number';
  }

  if (draft.line1.trim().length < 4) {
    errors.line1 = 'Enter flat/house number and street address';
  }

  if (draft.city.trim().length < 2) {
    errors.city = 'Enter a valid city name';
  }

  if (draft.state.trim().length < 2) {
    errors.state = 'Enter a valid state name';
  }

  if (!isValidIndianPincode(stripNonDigits(draft.pincode))) {
    errors.pincode = 'Enter a valid 6-digit Indian PIN code';
  }

  return errors;
}

/**
 * Generates a human-readable GRAIN order ID (e.g., "GRN-2026-847291").
 */
export function generateOrderId(referenceDate: Date = new Date()): string {
  const year = referenceDate.getFullYear();
  const suffix = String(Math.floor(100000 + Math.random() * 900000));
  return `GRN-${year}-${suffix}`;
}

/**
 * Computes an estimated Indian delivery date 4 dispatch days ahead (skipping Sundays).
 */
export function computeEstimatedDeliveryDate(
  referenceDate: Date = new Date(),
  dispatchDays: number = 4
): string {
  const target = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  let added = 0;
  while (added < dispatchDays) {
    target.setDate(target.getDate() + 1);
    if (target.getDay() !== 0) {
      added += 1;
    }
  }
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(target);
}

/**
 * Formats an ISO timestamp cleanly in Indian Standard Time for dispatch receipts.
 */
export function formatIstDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  const formatted = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(date);
  return `${formatted} IST`;
}
