import { AccountLinkPurpose } from './account-link.entity.js';
import {
  normalizeEmail,
  normalizePhoneNumber,
  normalizeStaffCode,
} from '../user-accounts/account-identifiers.js';
import {
  createInputSchema,
  InvalidInputError,
  readText,
} from '../validation/create-input-schema.js';

/** Deux portes d'entrée séparées : les bénéficiaires d'un côté, le personnel de l'autre. */
export type Audience = 'beneficiary' | 'staff';
export type AccountIdentifier = { audience: Audience; identifier: string };
export type SignInBody = AccountIdentifier & { password: string };
export type VerifyCodeBody = { challengeToken: string; code: string };
export type ResendCodeBody = Pick<VerifyCodeBody, 'challengeToken'>;
export type CheckLinkBody = { token: string; purpose: AccountLinkPurpose };
export type SetPasswordBody = CheckLinkBody & { password: string };

/** Mêmes règles que le front (lib/password-rules.ts). */
const PASSWORD_RULES = [
  /.{8}/su,
  /\p{Lu}/u,
  /\p{Ll}/u,
  /\d/,
  /[^\p{L}\p{N}\s]/u,
];

const normalizeIdentifier = (
  audience: Audience,
  identifier: string,
): string | null =>
  audience === 'staff'
    ? normalizeStaffCode(identifier)
    : (normalizeEmail(identifier) ?? normalizePhoneNumber(identifier));

function readAccountIdentifier(
  fields: Record<string, unknown>,
): AccountIdentifier {
  const audience = readText(fields, 'audience');
  if (audience !== 'beneficiary' && audience !== 'staff')
    throw new InvalidInputError('audience must be "beneficiary" or "staff"');
  const identifier = normalizeIdentifier(
    audience,
    readText(fields, 'identifier', 254),
  );
  if (!identifier) {
    throw new InvalidInputError(
      audience === 'staff'
        ? 'identifier must be a staff code'
        : 'identifier must be an email address or a phone number',
    );
  }
  return { audience, identifier };
}

function readLink(fields: Record<string, unknown>): CheckLinkBody {
  const purpose = Object.values(AccountLinkPurpose).find(
    (knownPurpose) => knownPurpose === fields.purpose,
  );
  if (!purpose)
    throw new InvalidInputError(
      'purpose must be "invitation" or "password_reset"',
    );
  return { token: readText(fields, 'token'), purpose };
}

export const signInSchema = createInputSchema<SignInBody>((fields) => ({
  ...readAccountIdentifier(fields),
  password: readText(fields, 'password'),
}));
export const forgotPasswordSchema = createInputSchema<AccountIdentifier>(
  readAccountIdentifier,
);
export const checkLinkSchema = createInputSchema<CheckLinkBody>(readLink);

export const setPasswordSchema = createInputSchema<SetPasswordBody>(
  (fields) => {
    const password = readText(fields, 'password');
    if (!PASSWORD_RULES.every((rule) => rule.test(password))) {
      throw new InvalidInputError(
        'password must have at least 8 characters, an uppercase letter, a lowercase letter, a digit and a special character',
      );
    }
    return { ...readLink(fields), password };
  },
);

export const twoFactorSchema = createInputSchema<{ isEnabled: boolean }>(
  ({ isEnabled }) => {
    if (typeof isEnabled !== 'boolean')
      throw new InvalidInputError('isEnabled must be true or false');
    return { isEnabled };
  },
);

export const verifyCodeSchema = createInputSchema<VerifyCodeBody>((fields) => {
  const code = readText(fields, 'code').trim();
  if (!/^\d{6}$/.test(code))
    throw new InvalidInputError('code must contain 6 digits');
  return { challengeToken: readText(fields, 'challengeToken'), code };
});

export const resendCodeSchema = createInputSchema<ResendCodeBody>((fields) => ({
  challengeToken: readText(fields, 'challengeToken'),
}));

/** Compte visé par une tentative de connexion (limitation des essais), ou une chaîne vide. Appelé avant la validation. */
export function readTargetedAccount(request: {
  body?: Record<string, unknown>;
}): string {
  const { audience, identifier } = request.body ?? {};
  if (
    typeof identifier !== 'string' ||
    (audience !== 'beneficiary' && audience !== 'staff')
  )
    return '';
  return normalizeIdentifier(audience, identifier) ?? '';
}
