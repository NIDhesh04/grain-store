import { describe, expect, it } from 'vitest';
import {
  COD_MAX_EXCLUSIVE,
  COD_UNAVAILABLE_REASON,
  FAIL_UPI_ERROR_MESSAGE,
  detectCardNetwork,
  formatCardExpiry,
  formatCardNumber,
  formatMaskedCardSummary,
  getCodStatus,
  isCodEligible,
  isFailUpi,
  isValidCardExpiry,
  isValidCardNumber,
  isValidCardholderName,
  isValidCvv,
  isValidIndianPhone,
  isValidIndianPincode,
  isValidLuhn,
  isValidNetBankingSelection,
  isValidUpiId,
  isValidUpiPayment,
  validateCardForm,
} from '../validation';

const REF_DATE = new Date(2026, 11, 20); // Dec 2026

describe('UPI validation & mock failure hook', () => {
  it('validates UPI IDs against standard handle format', () => {
    expect(isValidUpiId('nidhesh@okaxis')).toBe(true);
    expect(isValidUpiId('grain.studio_01-pay@okicici')).toBe(true);
    expect(isValidUpiId('fail@upi')).toBe(true);
    expect(isValidUpiId('a@upi')).toBe(false); // prefix < 2 chars
    expect(isValidUpiId('user@a')).toBe(false); // handle < 2 chars
    expect(isValidUpiId('user@upi123')).toBe(false); // digits in handle
    expect(isValidUpiId('missing-at-sign')).toBe(false);
    expect(isValidUpiId('')).toBe(false);
  });

  it('detects fail@upi case-insensitively with whitespace trimming', () => {
    expect(isFailUpi('fail@upi')).toBe(true);
    expect(isFailUpi('  FAIL@UPI  ')).toBe(true);
    expect(isFailUpi('ok@upi')).toBe(false);
    expect(FAIL_UPI_ERROR_MESSAGE).toBe(
      'Payment declined by bank for fail@upi. Check your UPI app or try another method.',
    );
  });

  it('accepts quick-pick UPI app or valid manual UPI ID', () => {
    expect(isValidUpiPayment('Google Pay', '')).toBe(true);
    expect(isValidUpiPayment(null, 'fail@upi')).toBe(true);
    expect(isValidUpiPayment(null, 'nidhesh@okhdfcbank')).toBe(true);
    expect(isValidUpiPayment(null, 'bad-id')).toBe(false);
    expect(isValidUpiPayment('', '')).toBe(false);
  });
});

describe('Card formatting, BIN network detection & Luhn check', () => {
  it('strips non-digits and formats into 4-digit groups up to 16 digits', () => {
    expect(formatCardNumber('4242-4242-4242-4242')).toBe('4242 4242 4242 4242');
    expect(formatCardNumber('4242abc4242424242429999')).toBe('4242 4242 4242 4242');
    expect(formatCardNumber('424212')).toBe('4242 12');
    expect(formatCardNumber('')).toBe('');
  });

  it('detects Visa, Mastercard (51-55 & 2221-2720), RuPay, and Unknown BINs', () => {
    // Visa
    expect(detectCardNetwork('4242 4242 4242 4242')).toBe('VISA');
    expect(detectCardNetwork('4')).toBe('VISA');

    // Mastercard 51–55
    expect(detectCardNetwork('5100 0000 0000 0000')).toBe('MASTERCARD');
    expect(detectCardNetwork('5599 1234 5678 9012')).toBe('MASTERCARD');
    // Mastercard 2221–2720
    expect(detectCardNetwork('2221 0000 0000 0000')).toBe('MASTERCARD');
    expect(detectCardNetwork('2500 1234 5678 9012')).toBe('MASTERCARD');
    expect(detectCardNetwork('2720 9999 9999 9999')).toBe('MASTERCARD');
    // Outside Mastercard 2-series boundaries
    expect(detectCardNetwork('2220 0000 0000 0000')).toBe('UNKNOWN');
    expect(detectCardNetwork('2721 0000 0000 0000')).toBe('UNKNOWN');

    // RuPay prefixes: 60, 6521, 6522, 81, 82, 508
    expect(detectCardNetwork('6070 9300 0000 0000')).toBe('RUPAY');
    expect(detectCardNetwork('6521 5000 0000 0000')).toBe('RUPAY');
    expect(detectCardNetwork('6522 1000 0000 0000')).toBe('RUPAY');
    expect(detectCardNetwork('8100 0000 0000 0000')).toBe('RUPAY');
    expect(detectCardNetwork('8200 0000 0000 0000')).toBe('RUPAY');
    expect(detectCardNetwork('5085 0000 0000 0000')).toBe('RUPAY');

    // Unknown
    expect(detectCardNetwork('3782 8224 6310 005')).toBe('UNKNOWN');
    expect(detectCardNetwork('6523 0000 0000 0000')).toBe('UNKNOWN');
    expect(detectCardNetwork('')).toBe('UNKNOWN');
  });

  it('validates Luhn checksum and 16-digit requirement', () => {
    // Standard Visa test card
    expect(isValidLuhn('4242 4242 4242 4242')).toBe(true);
    expect(isValidCardNumber('4242 4242 4242 4242')).toBe(true);

    // Single-digit mutation fails Luhn
    expect(isValidLuhn('4242 4242 4242 4243')).toBe(false);
    expect(isValidCardNumber('4242 4242 4242 4243')).toBe(false);

    // All zeros rejected
    expect(isValidLuhn('0000 0000 0000 0000')).toBe(false);

    // Valid Mastercard (5105 1051 0510 5100)
    expect(isValidCardNumber('5105 1051 0510 5100')).toBe(true);
    expect(detectCardNetwork('5105 1051 0510 5100')).toBe('MASTERCARD');

    // Short Luhn-valid number fails 16-digit requirement
    expect(isValidLuhn('79927398713')).toBe(true);
    expect(isValidCardNumber('79927398713')).toBe(false);
  });

  it('masks card summaries without leaking full card number', () => {
    expect(formatMaskedCardSummary('4242 4242 4242 4242')).toBe('Visa •••• 4242');
    expect(formatMaskedCardSummary('5105 1051 0510 5100')).toBe('Mastercard •••• 5100');
    expect(formatMaskedCardSummary('6070 9311 2233 4458')).toBe('RuPay •••• 4458');
  });
});

describe('Card expiry (MM/YY), CVV & aggregate card validation', () => {
  it('auto-inserts slash when formatting expiry input', () => {
    expect(formatCardExpiry('1')).toBe('1');
    expect(formatCardExpiry('12')).toBe('12');
    expect(formatCardExpiry('1228')).toBe('12/28');
    expect(formatCardExpiry('12/2899')).toBe('12/28');
  });

  it('checks MM/YY expiry accurately relative to current date (Dec 2026)', () => {
    // Current month is valid
    expect(isValidCardExpiry('12/26', REF_DATE)).toBe(true);
    // Next month / next year is valid
    expect(isValidCardExpiry('01/27', REF_DATE)).toBe(true);
    expect(isValidCardExpiry('08/30', REF_DATE)).toBe(true);

    // Previous month in current year is expired
    expect(isValidCardExpiry('11/26', REF_DATE)).toBe(false);
    // Past year is expired
    expect(isValidCardExpiry('12/25', REF_DATE)).toBe(false);

    // Invalid months
    expect(isValidCardExpiry('00/28', REF_DATE)).toBe(false);
    expect(isValidCardExpiry('13/28', REF_DATE)).toBe(false);

    // Malformed strings
    expect(isValidCardExpiry('1/28', REF_DATE)).toBe(false);
    expect(isValidCardExpiry('1228', REF_DATE)).toBe(false);
  });

  it('validates CVV, cardholder name, and complete card form', () => {
    expect(isValidCvv('123')).toBe(true);
    expect(isValidCvv('12')).toBe(false);
    expect(isValidCvv('1234')).toBe(false);
    expect(isValidCvv('12a')).toBe(false);

    expect(isValidCardholderName('Aarav Mehta')).toBe(true);
    expect(isValidCardholderName(' A ')).toBe(false);

    const validResult = validateCardForm(
      {
        number: '4242 4242 4242 4242',
        expiry: '12/26',
        cvv: '842',
        name: 'Aarav Mehta',
      },
      REF_DATE,
    );
    expect(validResult.valid).toBe(true);
    expect(validResult.network).toBe('VISA');
    expect(validResult.errors).toEqual({});

    const invalidResult = validateCardForm(
      {
        number: '4242 4242 4242 4243',
        expiry: '11/26',
        cvv: '12',
        name: ' ',
      },
      REF_DATE,
    );
    expect(invalidResult.valid).toBe(false);
    expect(invalidResult.errors.number).toBeDefined();
    expect(invalidResult.errors.expiry).toBeDefined();
    expect(invalidResult.errors.cvv).toBeDefined();
    expect(invalidResult.errors.name).toBeDefined();
  });
});

describe('Net Banking, COD boundary & Indian address helpers', () => {
  it('validates net banking bank selection', () => {
    expect(isValidNetBankingSelection('hdfc')).toBe(true);
    expect(isValidNetBankingSelection('hdfc', ['hdfc', 'sbi'])).toBe(true);
    expect(isValidNetBankingSelection('unknown', ['hdfc', 'sbi'])).toBe(false);
    expect(isValidNetBankingSelection('')).toBe(false);
    expect(isValidNetBankingSelection('   ')).toBe(false);
    expect(isValidNetBankingSelection(null)).toBe(false);
  });

  it('enforces COD eligibility strictly below ₹5,000 (₹4,999 vs ₹5,000)', () => {
    expect(COD_MAX_EXCLUSIVE).toBe(5000);
    expect(isCodEligible(4999)).toBe(true);
    expect(isCodEligible(5000)).toBe(false);
    expect(isCodEligible(5001)).toBe(false);
    expect(isCodEligible(449)).toBe(true);
    expect(isCodEligible(0)).toBe(false);
    expect(isCodEligible(-10)).toBe(false);

    expect(getCodStatus(4999)).toEqual({ eligible: true });
    expect(getCodStatus(5000)).toEqual({
      eligible: false,
      reason: COD_UNAVAILABLE_REASON,
    });
  });

  it('validates Indian phone numbers and 6-digit PIN codes', () => {
    expect(isValidIndianPhone('9845012345')).toBe(true);
    expect(isValidIndianPhone('5845012345')).toBe(false);
    expect(isValidIndianPhone('984501234')).toBe(false);

    expect(isValidIndianPincode('560038')).toBe(true);
    expect(isValidIndianPincode('060038')).toBe(false);
    expect(isValidIndianPincode('56003')).toBe(false);
  });
});
