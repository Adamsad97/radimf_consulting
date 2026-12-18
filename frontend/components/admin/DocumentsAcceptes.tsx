"use client";

import { useState } from "react";
import ChampDelai from "@/components/admin/ChampDelai";
import Interrupteur from "@/components/ui/Interrupteur";
import Message from "@/components/ui/Message";
import { BORNES_TAILLE_MO, formatsPossibles, lireDocumentsAcceptes, type IdFormat } from "@/lib/documents-acceptes";

/**
 * Documents acceptés : taille maximale par fichier et formats autorisés.
 * Aucune modification réelle tant que le back-end n'est pas branché.
 */
export default function DocumentsAcceptes() {
  const initiaux = lireDocumentsAcceptes();
  const [taille, setTaille] = useState(String(initiaux.tailleMaxMo));
  const [formats, setFormats] = useState<IdFormat[]>(initiaux.formats);
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [enregistre, setEnregistre] = useState(false);
  const libelles = formatsPossibles.filter((format) => formats.includes(format.id)).map((format) => format.libelle);

  function enregistrer() {
    const tailleEnMo = Number(taille);
    const trouvees: string[] = [];
    if (!Number.isInteger(tailleEnMo) || tailleEnMo < BORNES_TAILLE_MO.min || tailleEnMo > BORNES_TAILLE_MO.max) {
      trouvees.push(`Taille maximale : indiquez un nombre entier entre ${BORNES_TAILLE_MO.min} et ${BORNES_TAILLE_MO.max} Mo.`);
    }
    if (formats.length === 0) trouvees.push("Cochez au moins un format.");
    setErreurs(trouvees);
    // TODO : enregistrer via l'API (journal d'activité) ; l'API refuse aussi les fichiers hors réglages.
    setEnregistre(trouvees.length === 0);
  }

  return (
    <>
      <div className="delais">
        <ChampDelai libelle="Taille maximale d'un fichier"
          aide="Au-delà, le fichier est refusé avec un message (photos de téléphone : 2 à 5 Mo en général)."
          unite="Mo par fichier" valeur={taille} min={BORNES_TAILLE_MO.min} max={BORNES_TAILLE_MO.max}
          onChange={(valeur) => { setTaille(valeur); setEnregistre(false); }} />

        <fieldset className="delai permissions">
          <legend className="recherche-label">Formats acceptés</legend>
          {formatsPossibles.map((format) => {
            return (
              <Interrupteur key={format.id} libelle={<strong>{format.libelle}</strong>} detail={format.detail}
                actif={formats.includes(format.id)} etats={{ actif: "Accepté", inactif: "Refusé" }}
                onChange={(actif) => {
                  setFormats((liste) => (actif ? [...liste, format.id] : liste.filter((formatId) => formatId !== format.id)));
                  setEnregistre(false);
                }} />
            );
          })}
        </fieldset>
      </div>

      <p className="hint">
        Ce que voient les bénéficiaires et les agents : « Formats acceptés : {libelles.join(", ") || "—"} ·{" "}
        {taille || "?"} Mo maximum par fichier. »
      </p>

      {erreurs.length > 0 && (
        <div role="alert" className="notice-erreur">
          {erreurs.map((erreur) => (
            <p key={erreur} className="form-error">
              {erreur}
            </p>
          ))}
        </div>
      )}
      {enregistre && (
        <Message type="succes">
          Les réglages ont été enregistrés. Ils s&apos;appliquent au dépôt de pièces, au lien sécurisé, à la messagerie et à
          la réception à l&apos;agence.
        </Message>
      )}
      <button type="button" className="btn" onClick={enregistrer}>
        Enregistrer
      </button>
    </>
  );
}
