/** Prestation de l'agence : page « Tarifs » du site et prise de rendez-vous. `priceInCents` : null si elle est gratuite. */
export type ServiceOfferingDetails = { title: string; durationInMinutes: number; priceInCents: number | null; description: string; isBookableOnline: boolean };
export type ServiceOffering = ServiceOfferingDetails & { id: string };

/** Durées acceptées par l'API (en minutes). */
export const possibleDurations = [15, 30, 45, 60, 90, 120, 180];

/** « 15 minutes », « 1 heure », « 1 h 30 », « 2 heures ». */
export function formatDuration(durationInMinutes: number): string {
  if (durationInMinutes < 60) return `${durationInMinutes} minutes`;
  if (durationInMinutes % 60) return formatShortDuration(durationInMinutes);
  return durationInMinutes > 60 ? `${durationInMinutes / 60} heures` : "1 heure";
}

/** Durée courte pour les espaces réduits : « 15 min », « 1 h », « 1 h 30 ». */
export function formatShortDuration(durationInMinutes: number): string {
  if (durationInMinutes < 60) return `${durationInMinutes} min`;
  const minutes = durationInMinutes % 60;
  return `${Math.floor(durationInMinutes / 60)} h${minutes ? ` ${String(minutes).padStart(2, "0")}` : ""}`;
}

/** « Gratuit », « 40 € » pour un montant rond, « 55,50 € » sinon. */
export function formatPrice(priceInCents: number | null): string {
  if (priceInCents === null) return "Gratuit";
  const decimalCount = priceInCents % 100 ? 2 : 0;
  return `${new Intl.NumberFormat("fr-FR", { minimumFractionDigits: decimalCount, maximumFractionDigits: 2 }).format(priceInCents / 100)} €`;
}

const PRICE_PATTERN = /^\d{1,5}([.,]\d{1,2})?$/;
const MAXIMUM_PRICE_IN_CENTS = 1_000_000;
/** « 55,50 » → 5550 ; null si le montant n'est pas valable. */
export function parsePrice(text: string): number | null {
  if (!PRICE_PATTERN.test(text.trim())) return null;
  const priceInCents = Math.round(Number(text.replace(",", ".")) * 100);
  return priceInCents > 0 && priceInCents <= MAXIMUM_PRICE_IN_CENTS ? priceInCents : null;
}
