/** Nom et coordonnées d'une personne : bénéficiaire ou membre du personnel. */
export type PersonName = { firstName: string; lastName: string };
export type ContactDetails = PersonName & { email: string; phoneNumber: string };

export const getFullName = ({ firstName, lastName }: PersonName) => `${firstName} ${lastName}`;

/** « 0612345678 » → « 06 12 34 56 78 », et « ••••••••78 » → « •• •• •• •• 78 ». */
export const formatPhoneNumber = (phoneNumber: string) => phoneNumber.replace(/..(?=.)/g, "$& ");
