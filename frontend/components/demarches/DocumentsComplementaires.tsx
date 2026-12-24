"use client";

import { useEffect, useState } from "react";
import ApercuDocument from "@/components/depot/ApercuDocument";
import Pictogramme from "@/components/icones/Pictogramme";
import BoutonFichier from "@/components/ui/BoutonFichier";
import Message from "@/components/ui/Message";
import { formatTaille, versDocumentLocal, type DocumentLocal } from "@/lib/fichiers";
import { ajouterComplementaire, type Dossier } from "@/lib/mes-dossiers";
import IconeTrombone from "@/components/icones/IconeTrombone";

import { formatDateLongue } from "@/lib/dates";
type Props = { dossierId: string; envoyes: NonNullable<Dossier["complementaires"]> };

/**
 * Documents complémentaires : facultatifs, envoyés à l'initiative du bénéficiaire.
 * Comme pour un document demandé : Joindre, Voir / Remplacer, puis Envoyer.
 */
export default function DocumentsComplementaires({ dossierId, envoyes: initiaux }: Props) {
  const [envoyes, setEnvoyes] = useState(initiaux);
  const [choisi, setChoisi] = useState<DocumentLocal | null>(null);
  const [apercu, setApercu] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  // Libère l'adresse locale de l'aperçu quand le fichier change ou que l'on quitte la page.
  useEffect(() => () => { if (choisi) URL.revokeObjectURL(choisi.url); }, [choisi]);

  function envoyer() {
    if (!choisi) return;
    const document = { nom: choisi.fichier.name, envoyeLe: formatDateLongue.format(new Date()) };
    ajouterComplementaire(dossierId, document);
    setEnvoyes((liste) => [...liste, document]);
    setChoisi(null);
  }

  return (
    <>
    <ul className="demandes demandes-groupees">
      {envoyes.map((documentEnvoye, index) => (
        <li key={`${documentEnvoye.nom}-${index}`} className="demande">
          <span className="document-icone document-icone-recu" aria-hidden="true">
            <Pictogramme nom="horloge" className="document-icone-trace" />
          </span>
          <span className="file-infos">
            <span className="file-name">{documentEnvoye.nom}</span>
            <span className="file-meta">Envoyé le {documentEnvoye.envoyeLe}</span>
          </span>
          <span className="pill pill-neutre">Reçu</span>
        </li>
      ))}
      <li className={choisi ? "demande" : "demande demande-ajout"}>
        <span className="file-infos">
          {choisi && (
            <>
              <span className="file-name"><IconeTrombone className="icon icon-en-ligne" />{choisi.fichier.name}</span>
              <span className="file-meta">{formatTaille(choisi.fichier.size)}</span>
            </>
          )}
        </span>
        <span className="piece-actions">
          {choisi && (
            <button type="button" className="file-action" onClick={() => setApercu(true)}>
              Voir
            </button>
          )}
          <BoutonFichier onChoisir={(fichier) => { setChoisi(versDocumentLocal(fichier)); setErreur(null); }} onErreur={setErreur}>
            {choisi ? "Remplacer" : <><IconeTrombone />Ajouter un document</>}
          </BoutonFichier>
          {choisi && (
            <>
              <button type="button" className="file-action" onClick={() => setChoisi(null)}>
                Annuler
              </button>
              <button type="button" className="file-action" onClick={envoyer}>
                <Pictogramme nom="coche" className="icon" />
                Envoyer
              </button>
            </>
          )}
        </span>
        {erreur && <Message type="erreur">{erreur}</Message>}
      </li>
    </ul>
    <ApercuDocument document={apercu ? choisi : null} onFermer={() => setApercu(false)} />
    </>
  );
}
