/** Dates de l'API (UTC) affichées à l'heure de l'agence, quel que soit le fuseau du serveur ou du visiteur. */
const dateFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
const timeFormat = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

/** « 2 décembre 2026 ». */
export const formatDate = (isoDate: string) => dateFormat.format(new Date(isoDate));

/** « 2 décembre 2026 à 10:40 ». */
export const formatDateTime = (isoDate: string) => `${formatDate(isoDate)} à ${timeFormat.format(new Date(isoDate))}`;
