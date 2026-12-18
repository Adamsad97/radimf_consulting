"use client";

import { useId, useState, type FormEvent } from "react";
import ChampQuestion from "@/components/satisfaction/ChampQuestion";
import Message from "@/components/ui/Message";
import { versDateIso } from "@/lib/dates";
import { questionsSansReponse, repondre, type Questionnaire, type Valeurs } from "@/lib/satisfaction";
import { useQuestions } from "@/lib/satisfaction-memoire";
import { ajouterTemoignage } from "@/lib/temoignages";

type Props = {
  questionnaire: Questionnaire;
  onEnvoye: () => void;
  /** Fermer sans répondre : le questionnaire reste proposé (on peut y revenir plus tard). */
  onFermer: () => void;
};

/** Enquête de satisfaction : les questions définies par l'administrateur. Réponse anonyme pour l'équipe ; on peut fermer sans répondre. */
export default function FormAvis({ questionnaire, onEnvoye, onFermer }: Props) {
  const questions = useQuestions();
  const [valeurs, setValeurs] = useState<Valeurs>({});
  const [erreur, setErreur] = useState<string | null>(null);
  const ids = { publier: useId(), signature: useId() };
  const [publier, setPublier] = useState(false);
  const [signature, setSignature] = useState("");
  // Témoignage : la première réponse écrite, publiée seulement avec l'accord de la personne et la décision de l'administrateur.
  const questionEcrite = questions.find((question) => question.type === "texte");
  const temoignage = questionEcrite ? String(valeurs[questionEcrite.id] ?? "").trim() : "";

  function envoyer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const manquantes = questionsSansReponse(questions, valeurs);
    if (manquantes.length > 0) return setErreur(`Répondez aux questions obligatoires : ${manquantes.map((question) => `« ${question.intitule} »`).join(", ")}.`);
    if (publier && !temoignage) return setErreur("Écrivez un commentaire pour qu'il puisse être publié, ou décochez la case de publication.");
    const quand = versDateIso(new Date());
    if (publier) ajouterTemoignage({ texte: temoignage, signature: signature.trim(), contexte: questionnaire.libelle, quand, source: "enquete" });
    repondre(questionnaire, Object.fromEntries(Object.entries(valeurs).filter(([, valeur]) => String(valeur).trim() !== "")), quand);
    onEnvoye();
  }

  return (
    <form onSubmit={envoyer} noValidate className="form-avis">
      {questions.map((question) => (
        <ChampQuestion key={question.id} question={question} valeur={valeurs[question.id]}
          onChange={(valeur) => { setValeurs({ ...valeurs, [question.id]: valeur }); setErreur(null); }} />
      ))}
      {questionEcrite && (
        <div className="field-check">
          <input id={ids.publier} type="checkbox" checked={publier} onChange={(evenement) => { setPublier(evenement.target.checked); setErreur(null); }} />
          <label htmlFor={ids.publier}>J&apos;accepte que mon commentaire soit publié sur le site comme témoignage, si l&apos;équipe le retient</label>
        </div>
      )}
      {publier && (
        <div className="field">
          <label htmlFor={ids.signature}>Nom affiché sous le témoignage (facultatif)</label>
          <input id={ids.signature} maxLength={40} placeholder="Ex. : Aminata, ou A. D. Sans nom : « Un bénéficiaire »" value={signature}
            onChange={(evenement) => setSignature(evenement.target.value)} />
        </div>
      )}
      <p className="champ-aide">Votre réponse est anonyme : l&apos;équipe voit votre avis, pas votre nom.</p>
      {erreur && <Message type="erreur">{erreur}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onFermer}>Fermer sans répondre</button>
        <button type="submit" className="btn">Envoyer mon avis</button>
      </div>
    </form>
  );
}
