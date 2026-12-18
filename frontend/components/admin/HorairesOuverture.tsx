"use client";

import { useState } from "react";
import LigneJour from "@/components/disponibilites/LigneJour";
import Message from "@/components/ui/Message";
import { erreursPlages } from "@/lib/disponibilites";
import { horairesOuverture, type JourTravail } from "@/lib/horaires";

/**
 * Horaires d'ouverture de l'agence : jours ouverts et plages horaires.
 * Aucune modification réelle tant que le back-end n'est pas branché.
 */
export default function HorairesOuverture() {
  const [semaine, setSemaine] = useState<JourTravail[]>(horairesOuverture);
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [enregistre, setEnregistre] = useState(false);

  function modifier(jour: JourTravail) {
    setSemaine((liste) => liste.map((jourTravail) => (jourTravail.jour === jour.jour ? jour : jourTravail)));
    setEnregistre(false);
  }

  function enregistrer() {
    const trouvees = semaine.flatMap((jour) => erreursPlages(jour, { bornes: null, libelleActif: "Ouvert" }));
    if (!semaine.some((jourTravail) => jourTravail.actif)) trouvees.push("L'agence doit être ouverte au moins un jour.");
    setErreurs(trouvees);
    // TODO : enregistrer via l'API. Les créneaux proposés au public et le cadre des disponibilités
    // des agents suivent ; les agents dont des plages sortent des nouveaux horaires sont prévenus.
    setEnregistre(trouvees.length === 0);
  }

  return (
    <>
      <div className="semaine-type">
        {semaine.map((jour) => (
          <LigneJour key={jour.jour} jour={jour} onChange={modifier}
            libelles={{ actif: "Ouvert", inactif: "Fermé" }} bornes={null} />
        ))}
      </div>
      {erreurs.length > 0 && (
        <div role="alert" className="notice-erreur">
          {erreurs.map((erreur) => (
            <p key={erreur} className="form-error">
              {erreur}
            </p>
          ))}
        </div>
      )}
      {enregistre && (
        <Message type="succes">
          Les horaires d&apos;ouverture ont été enregistrés. La prise de rendez-vous et les disponibilités des agents
          en tiennent compte.
        </Message>
      )}
      <button type="button" className="btn" onClick={enregistrer}>
        Enregistrer les horaires
      </button>
    </>
  );
}
