/**
 * GS1 mod-10 check digits for GTIN-8 (EAN-8), GTIN-12 (UPC-A),
 * GTIN-13 (EAN-13), GTIN-14 (ITF-14) and SSCC-18.
 *
 * A valid check digit only proves the number is well formed. It does not
 * prove the number was assigned by GS1 or belongs to a given brand.
 */

export type Gs1Format = 'GTIN-8' | 'GTIN-12' | 'GTIN-13' | 'GTIN-14' | 'SSCC-18';

export const FORMAT_BY_LENGTH: Readonly<Record<number, Gs1Format>> = Object.freeze({
  8: 'GTIN-8',
  12: 'GTIN-12',
  13: 'GTIN-13',
  14: 'GTIN-14',
  18: 'SSCC-18',
});

export type CheckDigitStep = {
  digit: number;
  weight: 1 | 3;
  product: number;
};

export type ValidationResult = {
  /** True when the input is a supported length and its last digit is correct. */
  valid: boolean;
  /** The normalized digits (spaces and hyphens removed). */
  digits: string;
  format: Gs1Format | null;
  expectedCheckDigit: number | null;
  actualCheckDigit: number | null;
  /** Why the input is invalid, when it is. */
  reason: 'ok' | 'not_numeric' | 'unsupported_length' | 'wrong_check_digit';
};

/** Removes spaces and hyphens, which are common in printed and copied codes. */
export function normalize(input: string): string {
  return String(input).replace(/[\s-]/g, '');
}

/**
 * Weights the digits without the check digit from the right: the digit next
 * to the check digit is multiplied by 3, the next by 1, then 3, 1, and so on.
 */
export function checkDigitSteps(body: string): CheckDigitStep[] {
  const digits = normalize(body);
  if (!/^\d+$/.test(digits) || !(digits.length + 1 in FORMAT_BY_LENGTH)) {
    throw new RangeError('Body must be 7, 11, 12, 13 or 17 digits (the code without its check digit).');
  }
  return digits.split('').map((char, index) => {
    const digit = Number(char);
    const weight: 1 | 3 = (digits.length - index) % 2 === 1 ? 3 : 1;
    return { digit, weight, product: digit * weight };
  });
}

/** Computes the check digit for a code body (the code without its last digit). */
export function computeCheckDigit(body: string): number {
  const sum = checkDigitSteps(body).reduce((total, step) => total + step.product, 0);
  return (10 - (sum % 10)) % 10;
}

/** Appends the computed check digit to a code body. */
export function complete(body: string): string {
  const digits = normalize(body);
  return `${digits}${computeCheckDigit(digits)}`;
}

/** Validates a full GTIN-8/12/13/14 or SSCC-18 code. */
export function validate(input: string): ValidationResult {
  const digits = normalize(input);
  const base = { digits, format: null, expectedCheckDigit: null, actualCheckDigit: null };
  if (!/^\d+$/.test(digits)) return { ...base, valid: false, reason: 'not_numeric' };
  const format = FORMAT_BY_LENGTH[digits.length] ?? null;
  if (!format) return { ...base, valid: false, reason: 'unsupported_length' };
  const expectedCheckDigit = computeCheckDigit(digits.slice(0, -1));
  const actualCheckDigit = Number(digits.slice(-1));
  const valid = expectedCheckDigit === actualCheckDigit;
  return {
    valid,
    digits,
    format,
    expectedCheckDigit,
    actualCheckDigit,
    reason: valid ? 'ok' : 'wrong_check_digit',
  };
}

/** True for a well-formed GTIN-8/12/13/14 or SSCC-18 code. */
export function isValid(input: string): boolean {
  return validate(input).valid;
}

/**
 * Pads a valid GTIN-8/12/13 to the 14-digit form used in GS1 data carriers
 * and many product feeds. The check digit does not change when zeros are
 * added on the left.
 */
export function toGtin14(input: string): string {
  const result = validate(input);
  if (!result.valid || result.format === 'SSCC-18') {
    throw new RangeError('Input must be a valid GTIN-8, GTIN-12, GTIN-13 or GTIN-14.');
  }
  return result.digits.padStart(14, '0');
}

/** Converts a valid 12-digit UPC-A into its 13-digit EAN-13 form. */
export function upcToEan13(input: string): string {
  const result = validate(input);
  if (!result.valid || result.format !== 'GTIN-12') {
    throw new RangeError('Input must be a valid 12-digit UPC-A (GTIN-12).');
  }
  return `0${result.digits}`;
}
