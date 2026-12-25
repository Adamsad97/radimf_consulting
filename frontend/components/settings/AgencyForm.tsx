"use client";

import { useId, useState, type FormEvent } from "react";
import { updateAgency } from "@/app/actions/settings";
import Champ from "@/components/ui/Champ";
import Message from "@/components/ui/Message";
import type { Agency } from "@/lib/agency";
import { estEmail, estTelephone } from "@/lib/validation";

type AgencyField = { name: keyof Agency; label: string; hint: string; example: string; maximumLength: number; isRequired?: boolean };
const agencyFields: AgencyField[] = [
  { name: "name", label: "Nom de la structure", hint: "En-tête, pied de page et messages ({agence}).", example: "RADIMF", maximumLength: 100, isRequired: true },
  { name: "slogan", label: "Slogan", hint: "Pied de page.", example: "Le bon chemin ensemble.", maximumLength: 200 },
  { name: "postalAddress", label: "Adresse postale", hint: "Pied de page et page Contact (masquée si vide).", example: "12 rue …, 86000 Poitiers", maximumLength: 200 },
  { name: "serviceArea", label: "Zone d'intervention", hint: "Pied de page et page Contact.", example: "Poitiers · partout en France", maximumLength: 200, isRequired: true },
  { name: "phoneNumber", label: "Téléphone", hint: "Partout où l'on invite à appeler, et dans les messages ({téléphone}).", example: "06 12 34 56 78", maximumLength: 30, isRequired: true },
  { name: "email", label: "Adresse e-mail", hint: "Pied de page et page Contact.", example: "contact@radimf.fr", maximumLength: 254, isRequired: true },
];

function findAgencyErrors(agency: Agency): string[] {
  const errors = agencyFields.filter(({ name, isRequired }) => isRequired && !agency[name].trim()).map(({ label }) => `${label} : obligatoire.`);
  if (agency.phoneNumber.trim() && !estTelephone(agency.phoneNumber)) errors.push("Téléphone : numéro invalide (ex. : 06 12 34 56 78).");
  if (agency.email.trim() && !estEmail(agency.email)) errors.push("Adresse e-mail : invalide (ex. : contact@radimf.fr).");
  return errors;
}

/** Coordonnées de l'agence, avec un aperçu du pied de page. */
export default function AgencyForm({ agency }: { agency: Agency }) {
  const formId = useId();
  const [values, setValues] = useState(agency);
  const [errors, setErrors] = useState<string[]>([]);
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const inputErrors = findAgencyErrors(values);
    setErrors(inputErrors);
    if (inputErrors.length > 0) return;
    setIsSaving(true);
    const result = await updateAgency(values);
    setIsSaving(false);
    if (result.error !== null) return setErrors([result.error]);
    setValues(result.data.value);
    setIsSaved(true);
  }

  return (
    <form onSubmit={save} noValidate>
      {agencyFields.map(({ name, label, hint, example, maximumLength, isRequired }) => {
        const fieldId = `${formId}-${name}`;
        return (
          <Champ key={name} id={fieldId} label={isRequired ? label : `${label} (facultatif)`} requis={isRequired}>
            <input id={fieldId} value={values[name]} maxLength={maximumLength} placeholder={example}
              onChange={(event) => { setValues({ ...values, [name]: event.target.value }); setErrors([]); setIsSaved(false); }} />
            <p className="hint champ-aide">{hint}</p>
          </Champ>
        );
      })}

      <div className="apercu-modele">
        <span className="apercu-modele-titre">Aperçu du pied de page</span>
        <p>
          <strong>{values.name || "—"}</strong>
          {values.slogan && `\n${values.slogan}`}
          {"\n\n"}
          {values.postalAddress && `${values.postalAddress}\n`}
          {values.serviceArea}
          {`\n${values.email}\n${values.phoneNumber}`}
        </p>
      </div>

      {errors.length > 0 && (
        <div role="alert" className="notice-erreur">
          {errors.map((error) => <p key={error} className="form-error">{error}</p>)}
        </div>
      )}
      {isSaved && (
        <Message type="succes">
          Les coordonnées ont été enregistrées. Elles s&apos;appliquent au site (en-tête, pied de page, page Contact) et
          aux messages automatiques.
        </Message>
      )}
      <div className="booking-actions">
        <button type="submit" className="btn" disabled={isSaving}>Enregistrer</button>
      </div>
    </form>
  );
}
