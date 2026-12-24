"use client";

import { useEffect, useState } from "react";
import ApercuDocument from "@/components/depot/ApercuDocument";
import Pictogramme, { type NomPictogramme } from "@/components/icones/Pictogramme";
import BoutonFichier from "@/components/ui/BoutonFichier";
import Message from "@/components/ui/Message";
import { formatTaille, versDocumentLocal, type DocumentLocal } from "@/lib/fichiers";
import { libellesEtatDocument, marquerEnvoye, type Dossier, type EtatDocument } from "@/lib/mes-dossiers";
import IconeTrombone from "@/components/icones/IconeTrombone";

/** Icône d'état : vérifié, reçu (en cours de vérification), à envoyer. */
const icones: Record<EtatDocument, NomPictogramme> = { verifie: "document-controle", recu: "horloge", "a-envoyer": "envoi" };

const classes: Record<EtatDocument, string> = {
  "a-envoyer": "pill pill-a-faire",
  recu: "pill pill-neutre",
  verifie: "pill",
};

type Props = { dossierId: string; document: Dossier["documents"][number]; dossierTitre?: string };

/**
 * Un document demandé. S'il est à envoyer : « Joindre » directement sur la ligne,
 * puis Voir / Remplacer avant d'« Envoyer » (un document envoyé ne peut plus être ouvert).
 */
export default function DocumentDemande({ dossierId, document, dossierTitre }: Props) {
  const [etat, setEtat] = useState(document.etat);
  const [choisi, setChoisi] = useState<DocumentLocal | null>(null);
  const [apercu, setApercu] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoye, setEnvoye] = useState(false);

  // Libère l'adresse locale de l'aperçu quand le fichier change ou que l'on quitte la page.
  useEffect(() => () => { if (choisi) URL.revokeObjectURL(choisi.url); }, [choisi]);

  function choisir(fichier: File) {
    setChoisi(versDocumentLocal(fichier));
    setErreur(null);
  }

  function envoyer() {
    if (!choisi) return;
    marquerEnvoye(dossierId, document.nom);
    setEtat("recu");
    setChoisi(null);
    setEnvoye(true);
  }

  return (
    <li className="demande">
      <span className={`document-icone document-icone-${etat}`} aria-hidden="true">
        <Pictogramme nom={icones[etat]} className="document-icone-trace" />
      </span>
      <span className="file-infos">
        <span className="file-name">{document.nom}</span>
        {dossierTitre && <span className="file-meta">{dossierTitre}</span>}
        {choisi && (
          <span className="file-meta">
            <IconeTrombone className="icon icon-en-ligne" />{choisi.fichier.name} · {formatTaille(choisi.fichier.size)}
          </span>
        )}
      </span>
      <span className={classes[etat]}>{libellesEtatDocument[etat]}</span>

      {etat === "a-envoyer" && (
        <span className="piece-actions">
          {choisi && (
            <button type="button" className="file-action" onClick={() => setApercu(true)}>
              Voir
            </button>
          )}
          <BoutonFichier onChoisir={choisir} onErreur={setErreur}>
            {choisi ? "Remplacer" : <><IconeTrombone />Joindre</>}
          </BoutonFichier>
          {choisi && (
            <button type="button" className="file-action" onClick={envoyer}>
              <Pictogramme nom="coche" className="icon" />
              Envoyer
            </button>
          )}
        </span>
      )}

      {erreur && <Message type="erreur">{erreur}</Message>}
      {envoye && <Message type="succes">Document envoyé.</Message>}
      <ApercuDocument document={apercu ? choisi : null} onFermer={() => setApercu(false)} />
    </li>
  );
}
