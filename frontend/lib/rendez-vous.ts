/** Consultations fictives des tableaux de bord, tant qu'ils ne lisent pas l'API. */

import { libelleDuree, libellePrix, listePrestations } from "@/lib/prestations";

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

/** Consultations réservables, tirées des prestations fictives. */
const consultations: Consultation[] = listePrestations()
  .filter((prestation) => prestation.reservable)
  .map((prestation) => ({
    id: prestation.id,
    title: prestation.titre,
    duration: prestation.duree,
    durationLabel: libelleDuree(prestation.duree),
    price: libellePrix(prestation.prix),
    text: prestation.description,
  }));

const formatJourLong = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function jourLong(jour: Date): string {
  return formatJourLong.format(jour);
}
