/** Consultations fictives des tableaux de bord, tant qu'ils ne lisent pas l'API. */

type Consultation = {
  id: string;
  title: string;
  duration: number; // en minutes
  durationLabel: string;
  price: string;
  text: string;
};

/** Consultation d'un rendez-vous (la première par défaut). */
export const consultationDuRdv = (rdv: { consultationId: string }) =>
  consultations.find((consultation) => consultation.id === rdv.consultationId) ?? consultations[0];

const consultations: Consultation[] = [
  { id: "orientation", title: "Orientation initiale", duration: 15, durationLabel: "15 minutes", price: "Gratuit", text: "Premier échange pour comprendre votre besoin et vous orienter." },
  { id: "accompagnement", title: "Accompagnement administratif", duration: 60, durationLabel: "1 heure", price: "40 €", text: "Compréhension des courriers et démarches numériques." },
];

const formatJourLong = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function jourLong(jour: Date): string {
  return formatJourLong.format(jour);
}
