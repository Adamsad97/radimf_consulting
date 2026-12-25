"use client";

import { useState } from "react";
import ChampsCoordonnees, { type Coordonnees } from "@/components/formulaires/ChampsCoordonnees";
import type { ContactDetails, PersonName } from "@/lib/person";
import { aDesErreurs, erreursFormat } from "@/lib/validation";

type Options = {
  /** Début de l'identifiant des champs dans la page. */
  fieldPrefix: string;
  initialValues?: Partial<ContactDetails>;
  /** Sans lui, tous les champs sont obligatoires. */
  optionalField?: "email" | "phoneNumber";
  /** Message affiché s'il manque un champ obligatoire. */
  missingText: string;
  examples?: Partial<Coordonnees>;
};

/**
 * Coordonnées d'une personne dans un formulaire : `{form.fields}`, puis `form.validate()` à l'envoi.
 * Les champs sont partagés avec les formulaires publics, dont les noms ne sont pas encore passés en anglais.
 */
export function useContactDetailsForm({ fieldPrefix, initialValues = {}, optionalField, missingText, examples }: Options) {
  const [values, setValues] = useState<Coordonnees>({
    prenoms: initialValues.firstName ?? "",
    nom: initialValues.lastName ?? "",
    email: initialValues.email ?? "",
    telephone: initialValues.phoneNumber ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ReturnType<typeof erreursFormat>>();
  const contactDetails: ContactDetails = {
    firstName: values.prenoms.trim(), lastName: values.nom.trim(), email: values.email.trim(), phoneNumber: values.telephone.trim(),
  };

  return {
    contactDetails,
    error,
    setError,
    /** Reprend le nom tapé dans une recherche ; un nom vide n'efface pas la saisie. */
    fillName: ({ firstName, lastName }: PersonName) => {
      if (firstName) setValues((previousValues) => ({ ...previousValues, prenoms: firstName, nom: lastName }));
    },
    /** Vrai si la saisie est complète et bien formée ; sinon, l'erreur est affichée. */
    validate: (): boolean => {
      const isIncomplete = Object.entries(contactDetails).some(([fieldName, value]) => !value && fieldName !== optionalField);
      const formatErrors = erreursFormat(values);
      if (!isIncomplete) setFieldErrors(formatErrors);
      const newError = isIncomplete ? missingText : aDesErreurs(formatErrors) ? "Corrigez les champs signalés en rouge." : null;
      setError(newError);
      return newError === null;
    },
    fields: (
      <ChampsCoordonnees erreurs={fieldErrors} prefixe={fieldPrefix} valeurs={values} exemples={examples}
        facultatifs={optionalField && [optionalField === "email" ? "email" : "telephone"]}
        onChange={(fieldName, value) => {
          setValues((previousValues) => ({ ...previousValues, [fieldName]: value }));
          setError(null);
        }} />
    ),
  };
}
