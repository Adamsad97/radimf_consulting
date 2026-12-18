"use client";

import { useId, useState, type FormEvent } from "react";
import LienSecurise from "@/components/dossiers/LienSecurise";
import PieceDossier from "@/components/dossiers/PieceDossier";
import Section from "@/components/ui/Section";
import Vide from "@/components/ui/Vide";
import { DELAI_RELANCE_JOURS, aujourdhuiFormate, type DossierAgent } from "@/lib/dossiers-agent";
import { normaliser } from "@/lib/texte";
import { piecesAttendues } from "@/lib/types-dossier";
import { useTypesDossier } from "@/lib/types-dossier-memoire";

type Pieces = DossierAgent["pieces"];

type Props = {
  pieces: Pieces;
  etapes: DossierAgent["etapes"];
  aUnCompte: boolean;
  modifiable: boolean;
  onChange: (pieces: Pieces, message: string) => void;
  /** Demande de pièces, rattachées à l'étape en cours. */
  onDemander: (noms: string[]) => void;
  /** Type du dossier : propose les pièces habituelles de l'étape en cours. */
  typeId?: string;
};

/** Pièces du dossier : demander (rattachées à l'étape en cours), vérifier, lien sécurisé. */
export default function SectionPieces({ pieces, etapes, aUnCompte, modifiable, onChange, onDemander, typeId }: Props) {
  const types = useTypesDossier();
  const champId = useId();
  const [demande, setDemande] = useState("");
  const etapeEnCours = etapes.find((etape) => etape.etat === "en-cours");
  const titreEtape = (id: string) => etapes.find((etape) => etape.id === id)?.titre ?? "—";
  // Pièces habituelles de l'étape en cours (définies par l'administrateur), pas encore demandées.
  const suggerees = etapeEnCours
    ? piecesAttendues(types, typeId, etapeEnCours.titre).filter((pieceAttendue) => !pieces.some((piece) => normaliser(piece.nom) === normaliser(pieceAttendue)))
    : [];

  function changerPiece(id: string, changements: Partial<Pieces[number]>, message: string) {
    onChange(pieces.map((piece) => (piece.id === id ? { ...piece, ...changements } : piece)), message);
  }

  function demander(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!demande.trim()) return;
    onDemander([demande.trim()]);
    setDemande("");
  }

  return (
    <Section titre="Pièces du dossier">
      {pieces.length > 0 ? (
        <ul className="demandes">
          {pieces.map((piece) => (
            <PieceDossier key={piece.id} piece={piece} etapeTitre={titreEtape(piece.etapeId)} modifiable={modifiable}
              onValider={() => changerPiece(piece.id, { etat: "verifie", motif: undefined }, `« ${piece.nom} » vérifiée.`)}
              onRefuser={(motif) => changerPiece(piece.id, { etat: "a-envoyer", motif },
                `« ${piece.nom} » refusée (${motif}). Le bénéficiaire est invité à la renvoyer.`)}
              onRecueAgence={(copie) => changerPiece(piece.id, {
                // TODO : l'API enregistre la réception et la copie numérisée dans le dossier.
                etat: "a-verifier", canal: "agence", recuLe: aujourdhuiFormate(), motif: undefined,
                fichier: URL.createObjectURL(copie),
              }, `« ${piece.nom} » enregistrée comme reçue à l'agence. Vérifiez-la pour la valider.`)}
              onRemplacerCopie={(copie) => changerPiece(piece.id, {
                // TODO : l'API remplace le fichier (l'ancien est supprimé, le remplacement inscrit au journal).
                fichier: URL.createObjectURL(copie),
              }, `Copie de « ${piece.nom} » remplacée par « ${copie.name} ».`)} />
          ))}
        </ul>
      ) : (
        <Vide>Aucun document demandé.</Vide>
      )}

      {modifiable && etapeEnCours && (
        <>
          {suggerees.length > 0 && (
            <div className="pieces-suggerees">
              <p className="hint">Pièces habituelles pour l&apos;étape « {etapeEnCours.titre} » :</p>
              <div className="pieces-suggerees-boutons">
                {suggerees.map((nom) => (
                  <button key={nom} type="button" className="file-action" onClick={() => onDemander([nom])}>
                    + {nom}
                  </button>
                ))}
                {suggerees.length > 1 && (
                  <button type="button" className="btn btn-outline" onClick={() => onDemander(suggerees)}>
                    Tout demander ({suggerees.length})
                  </button>
                )}
              </div>
            </div>
          )}
          <form className="ajout-ligne" onSubmit={demander}>
            <label htmlFor={champId} className="texte-masque">Document à demander</label>
            <input id={champId} placeholder="Autre document à demander (ex. : attestation de la CAF)" value={demande}
              onChange={(evenement) => setDemande(evenement.target.value)} />
            <button type="submit" className="btn btn-outline">
              + Demander un document
            </button>
          </form>
          <p className="hint">
            Le document sera rattaché à l&apos;étape « {etapeEnCours.titre} ». Une relance est programmée
            automatiquement par e-mail dans {DELAI_RELANCE_JOURS} jours.
          </p>
          {!aUnCompte && (
            <>
              <p className="hint">
                Ce bénéficiaire n&apos;a pas de compte : il peut apporter ses documents à l&apos;agence, ou, s&apos;il
                le souhaite, les envoyer avec un lien sécurisé.
              </p>
              <LienSecurise />
            </>
          )}
        </>
      )}
    </Section>
  );
}
