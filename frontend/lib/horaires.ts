/** Horaires d'ouverture fictifs du paramétrage, tant que cet écran ne lit pas l'API. */

type Plage = { id: string; debut: string; fin: string }; // « HH:MM »
type JourTravail = { jour: string; actif: boolean; plages: Plage[] };

const matin = (jour: string): Plage => ({ id: `${jour}-1`, debut: "09:00", fin: "12:00" });
const apresMidi = (jour: string): Plage => ({ id: `${jour}-2`, debut: "14:00", fin: "17:00" });

/** Du lundi au dimanche (provisoire : 9 h – 12 h et 14 h – 17 h en semaine). */
const horaires: JourTravail[] = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"].map((jour) => {
  const ouvre = jour !== "Samedi" && jour !== "Dimanche";
  return { jour, actif: ouvre, plages: ouvre ? [matin(jour), apresMidi(jour)] : [] };
});

export function horairesOuverture(): JourTravail[] {
  // TODO : récupérer les horaires d'ouverture via l'API.
  return horaires;
}
