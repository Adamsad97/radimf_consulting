"use client";

import { useState } from "react";
import ChampDelai from "@/components/admin/ChampDelai";
import Message from "@/components/ui/Message";
import { bornesDelais, lireDelais, type Delais } from "@/lib/delais";

type Cle = keyof Delais;

const champs: { cle: Cle; libelle: string; aide: string; unite: (nombre: number) => string }[] = [
  {
    cle: "reservationMois",
    libelle: "Réservation à l'avance",
    aide: "Le public peut prendre rendez-vous jusqu'à cette limite dans le futur.",
    unite: () => "mois maximum",
  },
  {
    cle: "modificationHeures",
    libelle: "Modification ou annulation par le bénéficiaire",
    aide: "En deçà, il ne peut plus modifier ni annuler en ligne : il doit appeler l'agence.",
    unite: (nombre) => (nombre > 1 ? "heures avant le rendez-vous" : "heure avant le rendez-vous"),
  },
  {
    cle: "relanceJours",
    libelle: "Relance d'une pièce demandée",
    aide: "Si la pièce n'est pas reçue, une relance part automatiquement par e-mail.",
    unite: (nombre) => (nombre > 1 ? "jours après la demande" : "jour après la demande"),
  },
  {
    cle: "lienJours",
    libelle: "Validité du lien d'envoi sécurisé",
    aide: "Lien envoyé à une personne sans compte pour transmettre ses documents.",
    unite: (nombre) => (nombre > 1 ? "jours" : "jour"),
  },
];

/**
 * Délais de la plateforme : réservation, modification, relance, lien sécurisé.
 * Aucune modification réelle tant que le back-end n'est pas branché.
 */
export default function DelaisPlateforme() {
  const initiaux = lireDelais();
  const [valeurs, setValeurs] = useState<Record<Cle, string>>(() => ({
    reservationMois: String(initiaux.reservationMois),
    modificationHeures: String(initiaux.modificationHeures),
    relanceJours: String(initiaux.relanceJours),
    lienJours: String(initiaux.lienJours),
  }));
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [enregistre, setEnregistre] = useState(false);

  function enregistrer() {
    const trouvees = champs.flatMap(({ cle, libelle }) => {
      const nombre = Number(valeurs[cle]);
      const { min, max } = bornesDelais[cle];
      return Number.isInteger(nombre) && nombre >= min && nombre <= max ? [] : [`${libelle} : indiquez un nombre entier entre ${min} et ${max}.`];
    });
    setErreurs(trouvees);
    // TODO : enregistrer via l'API (journal d'activité). Les nouveaux délais s'appliquent aux
    // prochaines réservations, demandes de pièces et liens ; l'existant n'est pas modifié.
    setEnregistre(trouvees.length === 0);
  }

  return (
    <>
      <div className="delais">
        {champs.map(({ cle, libelle, aide, unite }) => (
          <ChampDelai key={cle} libelle={libelle} aide={aide} unite={unite(Number(valeurs[cle]))}
            valeur={valeurs[cle]} min={bornesDelais[cle].min} max={bornesDelais[cle].max}
            onChange={(valeur) => { setValeurs((valeursPrecedentes) => ({ ...valeursPrecedentes, [cle]: valeur })); setEnregistre(false); }} />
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
          Les délais ont été enregistrés. Ils s&apos;appliquent aux prochaines réservations, demandes de pièces et
          liens envoyés.
        </Message>
      )}
      <button type="button" className="btn" onClick={enregistrer}>
        Enregistrer les délais
      </button>
    </>
  );
}
