"use client";

import { useId, useState } from "react";
import FormAvis from "@/components/satisfaction/FormAvis";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import Vide from "@/components/ui/Vide";
import { BENEFICIAIRE_CONNECTE } from "@/lib/ateliers";
import { depuisDateIso, formatDateLongue } from "@/lib/dates";
import { libellesObjet, type Questionnaire } from "@/lib/satisfaction";
import { useQuestionnaires } from "@/lib/satisfaction-memoire";

/** Espace bénéficiaire : rendez-vous et ateliers à évaluer (une minute chacun). */
export default function MesAvis() {
  const titreId = useId();
  const questionnaires = useQuestionnaires().filter((questionnaire) => questionnaire.beneficiaireId === BENEFICIAIRE_CONNECTE.id);
  const [ouvert, setOuvert] = useState<Questionnaire | null>(null);
  const [merci, setMerci] = useState(false);

  return (
    <>
      {merci && <Message type="succes">Merci pour votre avis ! Il nous aide à améliorer notre accompagnement.</Message>}
      {questionnaires.length > 0 ? (
        <ul className="demandes">
          {questionnaires.map((questionnaire) => (
            <li key={questionnaire.id} className="demande">
              <span className="file-infos">
                <span className="file-name">{libellesObjet[questionnaire.objet]} : {questionnaire.libelle}</span>
                <span className="file-meta">
                  Le {formatDateLongue.format(depuisDateIso(questionnaire.date))}{questionnaire.agent && `, avec ${questionnaire.agent}`}
                </span>
              </span>
              <button type="button" className="btn" onClick={() => { setOuvert(questionnaire); setMerci(false); }}>Donner mon avis</button>
            </li>
          ))}
        </ul>
      ) : (
        <Vide>Aucun avis à donner pour le moment.</Vide>
      )}
      <Fenetre ouvert={ouvert !== null} onFermer={() => setOuvert(null)} titreId={titreId}>
        {ouvert && (
          <>
            <h2 id={titreId}>{libellesObjet[ouvert.objet]} : {ouvert.libelle}</h2>
            <FormAvis questionnaire={ouvert} onEnvoye={() => { setOuvert(null); setMerci(true); }} onFermer={() => setOuvert(null)} />
          </>
        )}
      </Fenetre>
    </>
  );
}
