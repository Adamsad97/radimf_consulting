"use client";

import { useId, useState } from "react";
import Champ from "@/components/ui/Champ";
import Message from "@/components/ui/Message";
import { site } from "@/lib/site";
import { estEmail, estTelephone } from "@/lib/validation";

type Valeurs = { name: string; slogan: string; adresse: string; location: string; phone: string; email: string };

const champs: { cle: keyof Valeurs; libelle: string; aide: string; requis: boolean; exemple: string }[] = [
  { cle: "name", libelle: "Nom de la structure", aide: "En-tête, pied de page et messages ({agence}).", requis: true, exemple: "RADIMF" },
  { cle: "slogan", libelle: "Slogan", aide: "Pied de page.", requis: false, exemple: "Le bon chemin ensemble." },
  { cle: "adresse", libelle: "Adresse postale", aide: "Pied de page et page Contact (masquée si vide).", requis: false, exemple: "12 rue …, 86000 Poitiers" },
  { cle: "location", libelle: "Zone d'intervention", aide: "Pied de page et page Contact.", requis: true, exemple: "Poitiers · partout en France" },
  { cle: "phone", libelle: "Téléphone", aide: "Partout où l'on invite à appeler, et dans les messages ({téléphone}).", requis: true, exemple: "06 12 34 56 78" },
  { cle: "email", libelle: "Adresse e-mail", aide: "Pied de page et page Contact.", requis: true, exemple: "contact@radimf.fr" },
];

/**
 * Coordonnées de l'agence, avec un aperçu du pied de page.
 * Aucune modification réelle tant que le back-end n'est pas branché.
 */
export default function CoordonneesAgence() {
  const prefixe = useId();
  const [valeurs, setValeurs] = useState<Valeurs>({
    name: site.name, slogan: site.slogan, adresse: site.adresse, location: site.location, phone: site.phone, email: site.email,
  });
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [enregistre, setEnregistre] = useState(false);

  function enregistrer() {
    const trouvees: string[] = [];
    for (const champ of champs) if (champ.requis && !valeurs[champ.cle].trim()) trouvees.push(`${champ.libelle} : obligatoire.`);
    if (valeurs.phone.trim() && !estTelephone(valeurs.phone)) trouvees.push("Téléphone : numéro invalide (ex. : 06 12 34 56 78).");
    if (valeurs.email.trim() && !estEmail(valeurs.email)) trouvees.push("Adresse e-mail : invalide (ex. : contact@radimf.fr).");
    setErreurs(trouvees);
    // TODO : enregistrer via l'API (journal d'activité) ; le site et les messages suivent.
    setEnregistre(trouvees.length === 0);
  }

  return (
    <>
      {champs.map((champ) => {
        const id = `${prefixe}-${champ.cle}`;
        return (
          <Champ key={champ.cle} id={id} label={champ.requis ? champ.libelle : `${champ.libelle} (facultatif)`} requis={champ.requis}>
            <input id={id} value={valeurs[champ.cle]} placeholder={champ.exemple}
              onChange={(evenement) => { setValeurs((valeursPrecedentes) => ({ ...valeursPrecedentes, [champ.cle]: evenement.target.value })); setErreurs([]); setEnregistre(false); }} />
            <p className="hint champ-aide">{champ.aide}</p>
          </Champ>
        );
      })}

      <div className="apercu-modele">
        <span className="apercu-modele-titre">Aperçu du pied de page</span>
        <p>
          <strong>{valeurs.name || "—"}</strong>
          {valeurs.slogan && `\n${valeurs.slogan}`}
          {"\n\n"}
          {valeurs.adresse && `${valeurs.adresse}\n`}
          {valeurs.location}
          {`\n${valeurs.email}\n${valeurs.phone}`}
        </p>
      </div>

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
          Les coordonnées ont été enregistrées. Elles s&apos;appliquent au site (en-tête, pied de page, page Contact) et
          aux messages automatiques.
        </Message>
      )}
      <div className="booking-actions">
        <button type="button" className="btn" onClick={enregistrer}>
          Enregistrer
        </button>
      </div>
    </>
  );
}
