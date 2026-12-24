/** Motif ILIKE « contient ce texte » ; % et _ sont cherchés tels quels. */
export const createSearchPattern = (search: string): string =>
  `%${search.replace(/[\\%_]/g, '\\$&')}%`;
