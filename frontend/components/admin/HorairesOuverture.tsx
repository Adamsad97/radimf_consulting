"use client";

import WeekEditor from "@/components/availability/WeekEditor";
import { horairesOuverture } from "@/lib/horaires";

/**
 * Horaires d'ouverture de l'agence : jours ouverts et plages horaires.
 * Aucune modification réelle tant que le back-end n'est pas branché.
 */
export default function HorairesOuverture() {
  return (
    <WeekEditor labels={{ open: "Ouvert", closed: "Fermé" }} emptyWeekError="L'agence doit être ouverte au moins un jour."
      initialDays={horairesOuverture().map(({ actif, plages }) => ({ isOpen: actif, periods: plages.map(({ debut, fin }) => ({ startTime: debut, endTime: fin })) }))}
      buttonText="Enregistrer les horaires"
      successText="Les horaires d'ouverture ont été enregistrés. La prise de rendez-vous et les disponibilités des agents en tiennent compte."
      // TODO : enregistrer via l'API. Les agents dont des plages sortent des nouveaux horaires sont prévenus.
      onSave={async () => null} />
  );
}
