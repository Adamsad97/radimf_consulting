"use client";

import { useState } from "react";
import ApercuDocument from "@/components/depot/ApercuDocument";
import FormRefusPiece from "@/components/dossiers/FormRefusPiece";
import ReceptionAgence from "@/components/dossiers/ReceptionAgence";
import IconeOeil from "@/components/icones/IconeOeil";
import BoutonFichier from "@/components/ui/BoutonFichier";
import Message from "@/components/ui/Message";
import { libellesEtatPiece, type DossierAgent, type EtatPiece } from "@/lib/dossiers-agent";
import { documentEnLigne } from "@/lib/fichiers";
import IconeTrombone from "@/components/icones/IconeTrombone";
import Pictogramme from "@/components/icones/Pictogramme";

type Piece = DossierAgent["pieces"][number];

const classes: Record<EtatPiece, string> = {
  "a-envoyer": "pill pill-neutre",
  "a-verifier": "pill pill-a-faire",
  verifie: "pill",
};

/**
 * Une pièce du dossier : étape, état ; pour une pièce attendue, « Reçue à l'agence » ;
 * pour une pièce reçue, Voir / Valider / Refuser.
 */
export default function PieceDossier({
  piece,
  etapeTitre,
  modifiable,
  onValider,
  onRefuser,
  onRecueAgence,
  onRemplacerCopie,
}: {
  piece: Piece;
  /** Étape à laquelle la pièce est rattachée. */
  etapeTitre: string;
  modifiable: boolean;
  onValider: () => void;
  onRefuser: (motif: string) => void;
  /** Document apporté en main propre, avec sa copie numérisée (obligatoire). */
  onRecueAgence: (copie: File) => void;
  /** Remplace la copie d'une pièce reçue à l'agence (erreur de fichier), tant qu'elle n'est pas vérifiée. */
  onRemplacerCopie: (copie: File) => void;
}) {
  const [refus, setRefus] = useState(false);
  const [reception, setReception] = useState(false);
  const [apercu, setApercu] = useState(false);
  const recue = piece.recuLe && piece.etat !== "a-envoyer";
  const verifiable = modifiable && piece.etat === "a-verifier";
  const copieRemplacable = verifiable && piece.canal === "agence";
  const [erreurCopie, setErreurCopie] = useState<string | null>(null);
  const provenance = piece.canal === "agence" ? ` à l'agence${piece.fichier ? "" : " (original papier)"}` : "";

  return (
    <li className="demande piece">
      <span className="file-infos">
        <span className="file-name">{piece.nom}</span>
        <span className="file-meta">
          Étape : {etapeTitre} · {recue ? `Reçue le ${piece.recuLe}${provenance}` : "Pas encore reçue"}
        </span>
        {piece.motif && piece.etat === "a-envoyer" && (
          <span className="piece-motif">Refusée : {piece.motif}. En attente d&apos;un nouvel envoi.</span>
        )}
      </span>
      <span className={classes[piece.etat]}>{libellesEtatPiece[piece.etat]}</span>

      {modifiable && piece.etat === "a-envoyer" && !reception && (
        <span className="piece-actions">
          <button type="button" className="file-action" onClick={() => setReception(true)}>
            <Pictogramme nom="reception" className="icon" />
            Reçue à l&apos;agence
          </button>
        </span>
      )}

      {reception && piece.etat === "a-envoyer" && (
        <ReceptionAgence nom={piece.nom} onAnnuler={() => setReception(false)}
          onEnregistrer={(copie) => {
            onRecueAgence(copie);
            setReception(false);
          }} />
      )}

      {/* Le document reçu s'ouvre toujours (pièce vérifiée, dossier clôturé, dossier partagé pour avis) ;
          seul le responsable d'un dossier en cours le valide ou le refuse. */}
      {(piece.fichier || verifiable) && !refus && (
        <span className="piece-actions">
          {piece.fichier && (
            <button type="button" className="file-action" onClick={() => setApercu(true)} aria-label={`Voir ${piece.nom}`}>
              <IconeOeil />
              <span className="file-action-label">Voir</span>
            </button>
          )}
          {copieRemplacable && (
            <BoutonFichier onErreur={setErreurCopie}
              onChoisir={(copie) => { setErreurCopie(null); onRemplacerCopie(copie); }}>
              {piece.fichier ? "Remplacer le fichier" : <><IconeTrombone />Joindre la copie</>}
            </BoutonFichier>
          )}
          {verifiable && (
            <>
              <button type="button" className="file-action" onClick={onValider}>
                <Pictogramme nom="coche" className="icon" />
                Valider
              </button>
              <button type="button" className="file-action file-action-danger" onClick={() => setRefus(true)}>
                Refuser
              </button>
            </>
          )}
        </span>
      )}

      {erreurCopie && <Message type="erreur">{erreurCopie}</Message>}

      {refus && piece.etat === "a-verifier" && (
        <FormRefusPiece onAnnuler={() => setRefus(false)}
          onRefuser={(motif) => {
            onRefuser(motif);
            setRefus(false);
          }} />
      )}
      <ApercuDocument document={apercu && piece.fichier ? documentEnLigne(piece.nom, piece.fichier) : null} onFermer={() => setApercu(false)}
        actions={verifiable && (
          <>
            <button type="button" className="file-action" onClick={() => { setApercu(false); onValider(); }}><Pictogramme nom="coche" className="icon" />Valider</button>
            <button type="button" className="file-action file-action-danger" onClick={() => { setApercu(false); setRefus(true); }}>Refuser</button>
          </>
        )} />
    </li>
  );
}
