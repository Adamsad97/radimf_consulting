"use client";

import { useState } from "react";
import LigneJour from "@/components/disponibilites/LigneJour";
import Message from "@/components/ui/Message";
import { enregistrerSemaineType, erreursPlages, semaineType, type JourTravail } from "@/lib/disponibilites";

/** Semaine type de l'agent : jours travaillés et plages horaires. */
export default function SemaineType() {
  const [semaine, setSemaine] = useState<JourTravail[]>(semaineType);
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [enregistre, setEnregistre] = useState(false);

  function modifier(jour: JourTravail) {
    setSemaine((liste) => liste.map((jourTravail) => (jourTravail.jour === jour.jour ? jour : jourTravail)));
    setEnregistre(false);
  }

  function enregistrer() {
    // Jours et heures libres : l'agent n'est pas limité aux horaires d'ouverture de l'agence.
    const trouvees = semaine.flatMap((jour) => erreursPlages(jour, { bornes: null }));
    setErreurs(trouvees);
    // TODO : enregistrer la semaine type via l'API (les créneaux proposés seront recalculés).
    if (trouvees.length === 0) enregistrerSemaineType(semaine);
    setEnregistre(trouvees.length === 0);
  }

  return (
    <>
      <div className="semaine-type">
        {semaine.map((jour) => (
          <LigneJour key={jour.jour} jour={jour} onChange={modifier} bornes={null} />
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
      {enregistre && <Message type="succes">Votre semaine type a bien été enregistrée.</Message>}
      <button type="button" className="btn" onClick={enregistrer}>
        Enregistrer la semaine type
      </button>
    </>
  );
}
