"use client";

import { useState } from "react";
import ChampDelai from "@/components/admin/ChampDelai";
import Message from "@/components/ui/Message";
import { BORNES_CONSERVATION, categoriesConservation, enregistrerConservation, useConservation, type CleConservation } from "@/lib/conservation";
import { inscrireJournal } from "@/lib/journal";

/** Durées de conservation (Paramétrage) : en mois, vides tant qu'elles ne sont pas fixées. */
export default function ConservationDonnees() {
  const actuelle = useConservation();
  const [valeurs, setValeurs] = useState<Record<CleConservation, string>>(() =>
    Object.fromEntries(categoriesConservation.map(({ cle }) => [cle, actuelle[cle] === null ? "" : String(actuelle[cle])])) as Record<CleConservation, string>);
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [enregistre, setEnregistre] = useState(false);
  const { min, max } = BORNES_CONSERVATION;

  function enregistrer() {
    const trouvees = categoriesConservation.flatMap(({ cle, libelle }) => {
      const nombre = Number(valeurs[cle]);
      return valeurs[cle].trim() === "" || (Number.isInteger(nombre) && nombre >= min && nombre <= max)
        ? [] : [`${libelle} : laissez vide, ou indiquez un nombre entier de mois entre ${min} et ${max}.`];
    });
    setErreurs(trouvees);
    if (trouvees.length > 0) return;
    enregistrerConservation(Object.fromEntries(categoriesConservation.map(({ cle }) => [cle, valeurs[cle].trim() ? Number(valeurs[cle]) : null])) as Record<CleConservation, number | null>);
    inscrireJournal({ auteur: "Vous", role: "admin", type: "parametrage", action: "Durées de conservation modifiées" });
    setEnregistre(true);
  }

  return (
    <>
      <Message type="info">
        Ces durées se fixent avec votre délégué à la protection des données ou un juriste. Tant qu&apos;une durée n&apos;est pas
        définie, rien n&apos;est archivé ni supprimé automatiquement.
      </Message>
      <div className="delais">
        {categoriesConservation.map(({ cle, libelle, aide }) => (
          <ChampDelai key={cle} libelle={libelle} aide={aide} unite={valeurs[cle].trim() ? "mois" : "mois · à définir"}
            valeur={valeurs[cle]} min={min} max={max}
            onChange={(valeur) => { setValeurs((precedentes) => ({ ...precedentes, [cle]: valeur })); setEnregistre(false); }} />
        ))}
      </div>
      {erreurs.length > 0 && (
        <div role="alert" className="notice-erreur">
          {erreurs.map((erreur) => <p key={erreur} className="form-error">{erreur}</p>)}
        </div>
      )}
      {enregistre && <Message type="succes">Les durées de conservation ont été enregistrées.</Message>}
      <button type="button" className="btn" onClick={enregistrer}>Enregistrer les durées</button>
    </>
  );
}
