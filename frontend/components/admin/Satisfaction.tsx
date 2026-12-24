"use client";

import Link from "next/link";
import { useId, useState } from "react";
import BarresHorizontales from "@/components/admin/BarresHorizontales";
import EnvoiEnquete from "@/components/admin/EnvoiEnquete";
import BandeauChiffres from "@/components/ui/BandeauChiffres";
import BlocTableau from "@/components/ui/BlocTableau";
import BoutonTri from "@/components/ui/BoutonTri";
import Interrupteur from "@/components/ui/Interrupteur";
import Message from "@/components/ui/Message";
import Pagination from "@/components/ui/Pagination";
import { useListe } from "@/components/ui/useListe";
import Vide from "@/components/ui/Vide";
import { depuisDateIso, formatDateLongue } from "@/lib/dates";
import { inscrireJournal } from "@/lib/journal";
import { changerEnvoi, libellesObjet, type Objet, type Question, type Reponse } from "@/lib/satisfaction";
import { useQuestions, useReglagesEnvoi, useReponses } from "@/lib/satisfaction-memoire";
import { nombre } from "@/lib/texte";
import IconeEtoile from "@/components/icones/IconeEtoile";

type Filtre = "tous" | Objet;
const libellesFiltre: Record<Filtre, string> = { tous: "Tous les avis", "rendez-vous": "Rendez-vous", atelier: "Ateliers" };
type FiltreNote = "toutes" | "basses" | "bonnes";
const libellesFiltreNote: Record<FiltreNote, string> = { toutes: "Toutes les notes", basses: "Notes basses (1 ou 2)", bonnes: "Bonnes notes (4 ou 5)" };
const garderNote: Record<FiltreNote, (note: number | undefined) => boolean> = {
  toutes: () => true, basses: (note) => note !== undefined && note <= 2, bonnes: (note) => note !== undefined && note >= 4,
};
const formatMoyenne = (valeur: number) => `${valeur.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} / 5`;
const moyenne = (notes: number[]) => (notes.length ? formatMoyenne(notes.reduce((total, note) => total + note, 0) / notes.length) : "—");

/** Résumé d'une question : moyenne et répartition (note), ou nombre de réponses par option (choix, oui / non). */
function ResultatQuestion({ question, reponses }: { question: Question; reponses: Reponse[] }) {
  const valeurs = reponses.map((reponse) => reponse.valeurs[question.id]).filter((valeur) => valeur !== undefined);
  if (question.type === "note") {
    const notes = valeurs.map(Number);
    return (
      <BlocTableau titre={question.intitule} ton="creme" avecMarge precision={`${nombre(notes.length, "réponse")} · moyenne ${moyenne(notes)}`}>
        <BarresHorizontales description={`Réponses par note : ${question.intitule}`}
          lignes={[5, 4, 3, 2, 1].map((note) => ({ libelle: nombre(note, "étoile"), valeur: notes.filter((valeur) => valeur === note).length }))} />
      </BlocTableau>
    );
  }
  const options = [...new Set([...(question.type === "oui-non" ? ["Oui", "Non"] : question.options), ...valeurs.map(String)])];
  return (
    <BlocTableau titre={question.intitule} ton="sable" avecMarge precision={nombre(valeurs.length, "réponse")}>
      <BarresHorizontales description={`Réponses : ${question.intitule}`} lignes={options.map((option) => ({ libelle: option, valeur: valeurs.filter((valeur) => valeur === option).length }))} />
    </BlocTableau>
  );
}

/** Satisfaction (administration) : envoi de l'enquête, indicateurs, résultats question par question, réponses écrites anonymes. */
export default function Satisfaction() {
  const filtreNoteId = useId();
  const envoi = useReglagesEnvoi();
  const questions = useQuestions();
  const [filtre, setFiltre] = useState<Filtre>("tous");
  const [filtreNote, setFiltreNote] = useState<FiltreNote>("toutes");
  const [retour, setRetour] = useState<string | null>(null);
  const reponses = useReponses().filter((reponse) => filtre === "tous" || reponse.objet === filtre);
  // La première question notée sert d'indicateur général (moyenne, avis négatifs, filtre des réponses écrites).
  const questionNote = questions.find((question) => question.type === "note");
  const noteDe = (reponse: Reponse) => (questionNote && typeof reponse.valeurs[questionNote.id] === "number" ? Number(reponse.valeurs[questionNote.id]) : undefined);
  const notes = reponses.map(noteDe).filter((note) => note !== undefined);
  const questionsEcrites = questions.filter((question) => question.type === "texte");
  const ecrites = useListe(
    reponses.flatMap((reponse) => questionsEcrites.filter((question) => reponse.valeurs[question.id] && garderNote[filtreNote](noteDe(reponse)))
      .map((question) => ({ reponse, question, texte: String(reponse.valeurs[question.id]) }))),
    { parPage: 5, dateDe: ({ reponse }) => reponse.quand },
  );

  function changer(cle: "apresRendezVous" | "apresAtelier", actif: boolean) {
    changerEnvoi({ [cle]: actif });
    inscrireJournal({ auteur: "Vous", role: "admin", type: "parametrage", action: `Enquête de satisfaction ${actif ? "activée" : "désactivée"} ${cle === "apresAtelier" ? "après un atelier" : "après un rendez-vous"}` });
  }

  return (
    <>
      {retour && <Message type="succes">{retour}</Message>}
      <h3>Envoi par e-mail</h3>
      <div className="booking-actions">
        <EnvoiEnquete onEnvoye={setRetour} />
        <Link href="/espace-admin/satisfaction/questionnaire" className="btn btn-outline">Modifier le questionnaire ({nombre(questions.length, "question")})</Link>
      </div>
      <h3 className="section-titre">Envoi automatique par e-mail</h3>
      <Interrupteur libelle="Après un rendez-vous effectué" detail="Un e-mail avec le lien de l'enquête part le lendemain." actif={envoi.apresRendezVous}
        onChange={(actif) => changer("apresRendezVous", actif)} />
      <Interrupteur libelle="Après un atelier suivi" detail="Envoyé aux personnes notées présentes." actif={envoi.apresAtelier}
        onChange={(actif) => changer("apresAtelier", actif)} />

      <div className="onglets section-titre" role="tablist" aria-label="Avis sur">
        {(Object.keys(libellesFiltre) as Filtre[]).map((choix) => (
          <button key={choix} type="button" role="tab" aria-selected={filtre === choix}
            className={filtre === choix ? "onglet onglet-actif bouton-lien" : "onglet bouton-lien"} onClick={() => { setFiltre(choix); ecrites.allerA(1); }}>
            {libellesFiltre[choix]}
          </button>
        ))}
      </div>

      {reponses.length > 0 ? (
        <>
          <BandeauChiffres chiffres={[
            { valeur: reponses.length, libelle: reponses.length > 1 ? "Réponses" : "Réponse", href: "#resultats", icone: "liste" },
            ...(questionNote ? [
              { valeur: moyenne(notes), libelle: "Note moyenne", href: "#resultats", icone: "etoile" as const },
              { valeur: notes.filter((note) => note <= 2).length, libelle: "Avis négatifs (1 ou 2)", href: "#reponses-ecrites", icone: "alerte" as const },
            ] : []),
          ]} />
          <h3 id="resultats" className="section-titre">Résultats par question</h3>
          <div className="colonnes-tableau">
            {questions.filter((question) => question.type !== "texte").map((question) => <ResultatQuestion key={question.id} question={question} reponses={reponses} />)}
          </div>
        </>
      ) : (
        <Vide>Aucune réponse pour le moment.</Vide>
      )}

      {questionsEcrites.length > 0 && (
        <>
          <h3 id="reponses-ecrites" className="section-titre">Réponses écrites</h3>
          <div className="filtres-journal">
            {questionNote && (
              <div className="filtre">
                <label htmlFor={filtreNoteId} className="recherche-label">Notes</label>
                <select id={filtreNoteId} value={filtreNote} onChange={(evenement) => { setFiltreNote(evenement.target.value as FiltreNote); ecrites.allerA(1); }}>
                  {(Object.keys(libellesFiltreNote) as FiltreNote[]).map((choix) => <option key={choix} value={choix}>{libellesFiltreNote[choix]}</option>)}
                </select>
              </div>
            )}
            <BoutonTri {...ecrites.tri} />
          </div>
          {ecrites.visibles.length > 0 ? (
            <ul key={ecrites.cle} className="demandes liste-paginee">
              {ecrites.visibles.map(({ reponse, question, texte }) => {
                const note = noteDe(reponse);
                return (
                  <li key={`${reponse.id}-${question.id}`} className={note !== undefined && note <= 2 ? "demande avis avis-negatif" : "demande avis"}>
                    <span className="file-infos">
                      {note !== undefined && <span className="avis-etoiles" role="img" aria-label={`${note} sur 5`}>{[1, 2, 3, 4, 5].map((rang) => <IconeEtoile key={rang} pleine={rang <= note} />)}</span>}
                      {questionsEcrites.length > 1 && <span className="file-meta">{question.intitule}</span>}
                      <span className="avis-commentaire">« {texte} »</span>
                      <span className="file-meta">
                        {libellesObjet[reponse.objet]} · {reponse.libelle}{reponse.agent && ` · avec ${reponse.agent}`} · le {formatDateLongue.format(depuisDateIso(reponse.quand))}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Vide>Aucune réponse écrite.</Vide>
          )}
          <Pagination {...ecrites.pagination} libelle="réponses écrites" />
        </>
      )}
    </>
  );
}
