"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import ApercuDocument from "@/components/depot/ApercuDocument";
import ListeDocuments from "@/components/depot/ListeDocuments";
import ZoneDepot from "@/components/depot/ZoneDepot";
import Message from "@/components/ui/Message";
import { erreurFichier, messageRefus, versDocumentLocal, type DocumentLocal } from "@/lib/fichiers";

/**
 * Envoi de documents : glisser-déposer ou sélection, aperçu de chaque document
 * et confirmation avant l'envoi (un document envoyé n'est plus consultable).
 * Aucun envoi réel tant que le back-end n'est pas branché.
 */
export default function DepotForm({
  onEnvoyer,
}: {
  /** Appelé avec les fichiers vérifiés au moment de l'envoi. */
  onEnvoyer?: (fichiers: File[]) => void;
} = {}) {
  const confirmationId = useId();
  const [documents, setDocuments] = useState<DocumentLocal[]>([]);
  const [apercu, setApercu] = useState<DocumentLocal | null>(null);
  const [verifie, setVerifie] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  // Libère les adresses locales des aperçus quand on quitte la page.
  const documentsRef = useRef(documents);
  useEffect(() => {
    documentsRef.current = documents;
  }, [documents]);
  useEffect(() => {
    return () => documentsRef.current.forEach((documentLocal) => URL.revokeObjectURL(documentLocal.url));
  }, []);

  function ajouter(liste: FileList) {
    const nouveaux = Array.from(liste);
    // Formats et taille maximale définis par l'administrateur.
    const refus = nouveaux.map(erreurFichier).filter((erreurPossible): erreurPossible is string => erreurPossible !== null);
    const clesDejaPresentes = new Set(documents.map((documentLocal) => documentLocal.cle));
    const ajouts: DocumentLocal[] = [];

    for (const fichier of nouveaux.filter((fichierPropose) => erreurFichier(fichierPropose) === null)) {
      const document = versDocumentLocal(fichier);
      if (clesDejaPresentes.has(document.cle)) {
        URL.revokeObjectURL(document.url);
        continue;
      }
      clesDejaPresentes.add(document.cle);
      ajouts.push(document);
    }

    setDocuments((actuels) => [...actuels, ...ajouts]);
    // La liste a changé : il faut la vérifier de nouveau.
    if (ajouts.length > 0) setVerifie(false);
    setErreur(refus.length > 0 ? messageRefus(refus) : null);
  }

  function retirer(document: DocumentLocal) {
    URL.revokeObjectURL(document.url);
    setDocuments((actuels) => actuels.filter((documentLocal) => documentLocal.cle !== document.cle));
    setErreur(null);
  }

  function envoyer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (documents.length === 0) {
      setErreur("Ajoutez au moins un document avant d’envoyer.");
      return;
    }
    if (!verifie) {
      setErreur(
        "Vérifiez vos documents avec le bouton « Voir », puis cochez la case de confirmation.",
      );
      return;
    }
    if (onEnvoyer) {
      onEnvoyer(documents.map((documentLocal) => documentLocal.fichier));
      return;
    }
    // TODO : envoyer les fichiers à l'API une fois le back-end disponible.
    alert("Démonstration uniquement : aucun document n’a été envoyé.");
  }

  return (
    <form onSubmit={envoyer} noValidate>
      <ZoneDepot onFichiers={ajouter} />

      {documents.length > 0 && (
        <>
          <ListeDocuments documents={documents} onVoir={setApercu} onRetirer={retirer} />
          <div className="field-check">
            <input
              id={confirmationId}
              type="checkbox"
              checked={verifie}
              onChange={(event) => {
                setVerifie(event.target.checked);
                setErreur(null);
              }}
            />
            <label htmlFor={confirmationId}>
              J&apos;ai vérifié mes documents. Je sais qu&apos;une fois envoyés, je ne
              pourrai plus les consulter.
            </label>
          </div>
        </>
      )}

      {erreur && <Message type="erreur">{erreur}</Message>}

      <button type="submit" className="btn">
        Envoyer
        {documents.length > 0 &&
          ` ${documents.length} document${documents.length > 1 ? "s" : ""}`}
      </button>

      <ApercuDocument document={apercu} onFermer={() => setApercu(null)} />
    </form>
  );
}
