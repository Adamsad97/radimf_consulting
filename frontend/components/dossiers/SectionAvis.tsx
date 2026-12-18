"use client";

import { useId, useState, type FormEvent } from "react";
import FenetrePartage from "@/components/dossiers/FenetrePartage";
import Section from "@/components/ui/Section";
import { useConfirmation } from "@/components/ui/useConfirmation";
import { agentsAffectables } from "@/lib/affectations";
import { nomCompte } from "@/lib/comptes";
import { aujourdhuiFormate, nouvelIdDossier, type Avis, type Partage } from "@/lib/dossiers-agent";

type Props = {
  partage: Partage;
  avis: Avis[];
  /** Responsable du dossier : il gère le partage. Sinon, agent invité qui donne son avis. */
  responsable: boolean;
  /** Dossier en cours : on peut partager et donner son avis. */
  actif: boolean;
  onPartage: (partage: Partage, message: string) => void;
  onAvis: (avis: Avis[], message: string) => void;
};

/** « Avis des collègues » : partage du dossier pour avis, question posée, avis reçus et réponse. */
export default function SectionAvis({ partage, avis, responsable, actif, onPartage, onAvis }: Props) {
  const champId = useId();
  const [texte, setTexte] = useState("");
  const [fenetre, setFenetre] = useState(false);
  const partageActif = partage.mode !== "prive";
  const confirmation = useConfirmation();

  // Un agent invité ne voit cette section que si le dossier est partagé ; le responsable la voit toujours.
  if (!responsable && !partageActif) return null;

  const destinataires =
    partage.mode === "tous"
      ? "tous les agents"
      : agentsAffectables().filter((agent) => partage.agents.includes(agent.id)).map(nomCompte).join(", ");

  function ajouter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!texte.trim()) return;
    // TODO : l'API prévient le responsable du dossier (ou les invités, pour une réponse).
    onAvis([{ id: nouvelIdDossier("av"), date: aujourdhuiFormate(), auteur: "Vous", texte: texte.trim() }, ...avis],
      responsable ? "Réponse ajoutée." : "Votre avis a été transmis au responsable du dossier.");
    setTexte("");
  }

  return (
    <Section titre="Avis des collègues">
      {partageActif && (
        <div className="note partage-question">
          <p className="transmission-entete">
            Partagé avec <strong>{destinataires}</strong>{partage.depuis ? ` depuis le ${partage.depuis}` : ""}
          </p>
          <p className="transmission-texte">{partage.question}</p>
        </div>
      )}

      {responsable && actif && (
        <div className="booking-actions">
          <button type="button" className="btn btn-outline" onClick={() => setFenetre(true)}>
            {partageActif ? "Modifier le partage" : "Demander un avis"}
          </button>
          {partageActif && (
            <button type="button" className="btn btn-outline-danger"
              onClick={() => confirmation.demander({ titre: "Arrêter le partage ?", libelleConfirmer: "Arrêter le partage",
                texte: "Les agents invités n'auront plus accès au dossier. Les avis reçus restent visibles.",
                caseAConfirmer: "Je confirme l'arrêt du partage de ce dossier",
                action: () => onPartage({ mode: "prive", agents: [], question: "" }, "Le dossier n'est plus partagé. Les avis reçus restent visibles.") })}>
              Arrêter le partage
            </button>
          )}
        </div>
      )}

      {avis.length > 0 && (
        <ul className="observations">
          {avis.map((avisDonne) => (
            <li key={avisDonne.id} className="note observation">
              <span className="observation-date">{avisDonne.date} · {avisDonne.auteur}</span>
              {avisDonne.texte}
            </li>
          ))}
        </ul>
      )}

      {actif && partageActif && (
        <form onSubmit={ajouter}>
          <label htmlFor={champId} className="texte-masque">{responsable ? "Répondre" : "Votre avis"}</label>
          <textarea id={champId} className="redaction-champ" value={texte} onChange={(evenement) => setTexte(evenement.target.value)}
            placeholder={responsable ? "Répondre ou remercier vos collègues…" : "Votre avis sur la question posée…"} />
          <button type="submit" className="btn btn-outline">
            {responsable ? "Répondre" : "Donner mon avis"}
          </button>
        </form>
      )}

      {confirmation.fenetre}
      <FenetrePartage ouvert={fenetre} partage={partage} onFermer={() => setFenetre(false)}
        onPartager={(nouveau) => {
          setFenetre(false);
          onPartage({ ...nouveau, depuis: aujourdhuiFormate() },
            nouveau.mode === "tous" ? "Dossier partagé avec tous les agents pour avis." : "Dossier partagé avec les agents choisis pour avis.");
        }} />
    </Section>
  );
}
