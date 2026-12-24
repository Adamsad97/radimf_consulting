const EMAIL_PATTERN = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;
const PHONE_NUMBER_PATTERN = /^0[1-9]\d{8}$/;
const STAFF_CODE_PATTERN = /^\d{8}[A-Z]$/;

const matchOrNull = (value: string, pattern: RegExp): string | null =>
  pattern.test(value) ? value : null;

export const normalizeEmail = (value: string): string | null =>
  matchOrNull(value.trim().toLowerCase(), EMAIL_PATTERN);

/** « +33 6 12 34 56 78 » ou « 06.12.34.56.78 » → « 0612345678 », sans vérifier que le numéro est complet. */
export const cleanPhoneNumber = (value: string): string =>
  value.replace(/[\s.-]/g, '').replace(/^(?:\+|00)33/, '0');

export const normalizePhoneNumber = (value: string): string | null =>
  matchOrNull(cleanPhoneNumber(value), PHONE_NUMBER_PATTERN);

/** « 4827 1936 d » → « 48271936D ». */
export const normalizeStaffCode = (value: string): string | null =>
  matchOrNull(value.replace(/\s/g, '').toUpperCase(), STAFF_CODE_PATTERN);

/** « aicha.d@radimf.fr » → « a••••@radimf.fr ». */
export const maskEmail = (email: string): string =>
  `${email.charAt(0)}••••${email.slice(email.indexOf('@'))}`;

/** « 48271936D » → « ••••••••D ». */
export const maskStaffCode = (staffCode: string): string =>
  staffCode.replace(/\d/g, '•');

/** « 0612345678 » → « ••••••••78 ». */
export const maskPhoneNumber = (phoneNumber: string): string =>
  phoneNumber.replace(/\d(?=\d{2})/g, '•');
