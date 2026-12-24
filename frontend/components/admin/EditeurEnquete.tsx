"use client";

import { useId, useState, type FormEvent } from "react";
import ChampQuestion from "@/components/satisfaction/ChampQuestion";
import BoutonRetirer from "@/components/ui/BoutonRetirer";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Interrupteur from "@/components/ui/Interrupteur";
import Message from "@/components/ui/Message";
import Vide from "@/components/ui/Vide";
import { inscrireJournal } from "@/lib/journal";
import { enregistrerQuestions, erreursQuestion, libellesType, nouvelIdQuestion, type Question, type TypeQuestion, type Valeurs } from "@/lib/satisfaction";
import { useQuestions } from "@/lib/satisfaction-memoire";
import { deplacerElement, nombre } from "@/lib/texte";
import IconeChevron from "@/components/icones/IconeChevron";

/**
 * Questionnaire de l'enquête (administrateur) : ajouter, modifier, ordonner, retirer des questions ; aperçu tel que le voit
 * le bénéficiaire. Les bénéficiaires reçoivent exactement ces questions, dans cet ordre.
 */
export default function EditeurEnquete() {
  const apercuId = useId();
  const questions = useQuestions();
  const [edition, setEdition] = useState<Question | "nouvelle" | null>(null);
  const [apercu, setApercu] = useState(false);
  // Aperçu utilisable (on peut cliquer les réponses pour essayer), rien n'est enregistré.
  const [essai, setEssai] = useState<Valeurs>({});
  const [retour, setRetour] = useState<string | null>(null);
  const changer = (nouvelles: Question[], action: string, message: string) => {
    enregistrerQuestions(nouvelles);
    inscrireJournal({ auteur: "Vous", role: "admin", type: "parametrage", action, objet: "Enquête de satisfaction" });
    setRetour(message);
  };

  return (
    <>
      {retour && <Message type="succes">{retour}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn" onClick={() => { setEdition("nouvelle"); setRetour(null); }}>+ Ajouter une question</button>
        <button type="button" className="btn btn-outline" onClick={() => { setEssai({}); setApercu(true); }} disabled={questions.length === 0}>Aperçu</button>
      </div>
      <p className="hint">{nombre(questions.length, "question")} envoyée{questions.length > 1 ? "s" : ""} aux bénéficiaires, dans cet ordre.</p>

      {questions.length > 0 ? (
        <ol className="demandes">
          {questions.map((question, index) => (
            <li key={question.id} className="demande">
              <span className="participant-rang">{index + 1}</span>
              <span className="file-infos">
                <span className="file-name">{question.intitule}</span>
                <span className="file-meta">
                  {libellesType[question.type]}{question.type === "choix" && ` : ${question.options.join(" / ")}`} · {question.obligatoire ? "obligatoire" : "facultative"}
                </span>
              </span>
              <span className="piece-actions">
                <button type="button" className="file-action" disabled={index === 0} aria-label={`Monter la question ${index + 1}`}
                  onClick={() => changer(deplacerElement(questions, index, -1), "Question de l'enquête déplacée", "L'ordre des questions a été modifié.")}><IconeChevron sens="haut" className="icon" /></button>
                <button type="button" className="file-action" disabled={index === questions.length - 1} aria-label={`Descendre la question ${index + 1}`}
                  onClick={() => changer(deplacerElement(questions, index, 1), "Question de l'enquête déplacée", "L'ordre des questions a été modifié.")}><IconeChevron sens="bas" className="icon" /></button>
                <button type="button" className="file-action" onClick={() => { setEdition(question); setRetour(null); }}>Modifier</button>
                <BoutonRetirer description={`la question « ${question.intitule} »`} consequence="Elle ne sera plus posée. Les réponses déjà reçues sont gardées."
                  onClick={() => changer(questions.filter((existante) => existante.id !== question.id), "Question de l'enquête retirée", "La question a été retirée.")} />
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <Vide>Aucune question : ajoutez-en au moins une pour pouvoir envoyer l&apos;enquête.</Vide>
      )}

      <FenetreQuestion question={edition} onFermer={() => setEdition(null)}
        onEnregistrer={(question) => {
          const nouvelle = edition === "nouvelle";
          changer(nouvelle ? [...questions, question] : questions.map((existante) => (existante.id === question.id ? question : existante)),
            nouvelle ? "Question ajoutée à l'enquête" : "Question de l'enquête modifiée", nouvelle ? "La question a été ajoutée à la fin du questionnaire." : "La question a été modifiée.");
          setEdition(null);
        }} />

      <Fenetre ouvert={apercu} onFermer={() => setApercu(false)} titreId={apercuId} className="modal modal-large">
        <h2 id={apercuId}>Aperçu : ce que voit le bénéficiaire</h2>
        <div className="form-avis">
          {questions.map((question) => (
            <ChampQuestion key={question.id} question={question} valeur={essai[question.id]} onChange={(valeur) => setEssai({ ...essai, [question.id]: valeur })} />
          ))}
        </div>
        <div className="booking-actions">
          <button type="button" className="btn btn-outline" onClick={() => setApercu(false)}>Fermer</button>
        </div>
      </Fenetre>
    </>
  );
}

type PropsFenetre = { question: Question | "nouvelle" | null; onFermer: () => void; onEnregistrer: (question: Question) => void };

function FenetreQuestion({ question, onFermer, onEnregistrer }: PropsFenetre) {
  const titreId = useId();
  return (
    <Fenetre ouvert={question !== null} onFermer={onFermer} titreId={titreId}>
      {question && <FormQuestion key={question === "nouvelle" ? "nouvelle" : question.id} question={question === "nouvelle" ? null : question}
        titreId={titreId} onFermer={onFermer} onEnregistrer={onEnregistrer} />}
    </Fenetre>
  );
}

function FormQuestion({ question, titreId, onFermer, onEnregistrer }: Omit<PropsFenetre, "question"> & { question: Question | null; titreId: string }) {
  const ids = { intitule: useId(), type: useId(), options: useId() };
  const [intitule, setIntitule] = useState(question?.intitule ?? "");
  const [type, setType] = useState<TypeQuestion>(question?.type ?? "note");
  const [options, setOptions] = useState((question?.options ?? []).join("\n"));
  const [obligatoire, setObligatoire] = useState(question?.obligatoire ?? true);
  const [erreur, setErreur] = useState<string | null>(null);

  function enregistrer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const valeurs = { intitule: intitule.trim(), type, obligatoire, options: type === "choix" ? options.split("\n").map((option) => option.trim()).filter(Boolean) : [] };
    const probleme = erreursQuestion(valeurs);
    if (probleme) return setErreur(probleme);
    onEnregistrer({ id: question?.id ?? nouvelIdQuestion(), ...valeurs });
  }

  return (
    <form onSubmit={enregistrer} noValidate>
      <h2 id={titreId}>{question ? "Modifier la question" : "Nouvelle question"}</h2>
      <Champ id={ids.intitule} label="Question" requis>
        <input id={ids.intitule} maxLength={150} placeholder="Ex. : Le délai pour obtenir un rendez-vous vous a-t-il convenu ?" value={intitule}
          onChange={(evenement) => { setIntitule(evenement.target.value); setErreur(null); }} />
      </Champ>
      <Champ id={ids.type} label="Type de réponse">
        <select id={ids.type} value={type} onChange={(evenement) => { setType(evenement.target.value as TypeQuestion); setErreur(null); }}>
          {(Object.keys(libellesType) as TypeQuestion[]).map((typePossible) => <option key={typePossible} value={typePossible}>{libellesType[typePossible]}</option>)}
        </select>
      </Champ>
      {type === "choix" && (
        <Champ id={ids.options} label="Options proposées (une par ligne)" requis>
          <textarea id={ids.options} rows={4} placeholder={"Très satisfait\nSatisfait\nPeu satisfait"} value={options}
            onChange={(evenement) => { setOptions(evenement.target.value); setErreur(null); }} />
        </Champ>
      )}
      <Interrupteur libelle="Réponse obligatoire" actif={obligatoire} etats={{ actif: "Oui", inactif: "Non" }} onChange={setObligatoire} />
      {erreur && <Message type="erreur">{erreur}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onFermer}>Annuler</button>
        <button type="submit" className="btn">{question ? "Enregistrer" : "Ajouter la question"}</button>
      </div>
    </form>
  );
}
