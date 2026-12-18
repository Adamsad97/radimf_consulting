"use client";

import { useId, useState, type FormEvent } from "react";
import ChampsCoordonnees, { coordonneesVides, type Coordonnees } from "@/components/formulaires/ChampsCoordonnees";
import Champ from "@/components/ui/Champ";
import Message from "@/components/ui/Message";
import type { Participant } from "@/lib/ateliers";
import { aDesErreurs, erreursFormat } from "@/lib/validation";

export type Inscription = Omit<Participant, "id" | "parAgence" | "presence">;

type Props = {
  /** Préfixe des identifiants des champs. */
  prefixe: string;
  /** Coordonnées déjà connues (compte du bénéficiaire). */
  initiales?: Coordonnees;
  libelleEnvoyer: string;
  onAnnuler?: () => void;
  /** Enregistre l'inscription ; renvoie un message d'erreur (déjà inscrit…) ou null. */
  onInscrire: (inscription: Inscription) => string | null;
};

/** Inscription à un atelier (en ligne ou à l'agence) : nom, prénom, e-mail obligatoires ; téléphone et besoin particulier facultatifs. */
export default function FormInscription({ prefixe, initiales = coordonneesVides, libelleEnvoyer, onAnnuler, onInscrire }: Props) {
  const besoinId = useId();
  const [coordonnees, setCoordonnees] = useState(initiales);
  const [besoin, setBesoin] = useState("");
  const [erreursChamps, setErreursChamps] = useState<ReturnType<typeof erreursFormat>>();
  const [erreur, setErreur] = useState<string | null>(null);

  function envoyer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { nom, prenoms, telephone, email } = coordonnees;
    if (!nom.trim() || !prenoms.trim() || !email.trim()) return setErreur("Renseignez le nom, le prénom et l'adresse e-mail.");
    const formats = erreursFormat(coordonnees);
    setErreursChamps(formats);
    if (aDesErreurs(formats)) return setErreur("Corrigez les champs signalés en rouge.");
    setErreur(onInscrire({ prenoms: prenoms.trim(), nom: nom.trim(), email: email.trim(), telephone: telephone.trim() || undefined, besoin: besoin.trim() || undefined }));
  }

  return (
    <form onSubmit={envoyer} noValidate>
      <ChampsCoordonnees prefixe={prefixe} valeurs={coordonnees} erreurs={erreursChamps} facultatifs={["telephone"]}
        onChange={(champ, valeur) => { setCoordonnees({ ...coordonnees, [champ]: valeur }); setErreur(null); }} />
      <Champ id={besoinId} label="Besoin particulier (facultatif)">
        <textarea id={besoinId} rows={2} maxLength={200} value={besoin} placeholder="Ex. : accès en fauteuil roulant, interprète, venue avec un enfant…"
          onChange={(evenement) => setBesoin(evenement.target.value)} />
      </Champ>
      <p className="champ-aide">L&apos;adresse e-mail sert à confirmer l&apos;inscription, à envoyer un rappel la veille et à prévenir si une place se libère.</p>
      {erreur && <Message type="erreur">{erreur}</Message>}
      <div className="booking-actions">
        {onAnnuler && <button type="button" className="btn btn-outline" onClick={onAnnuler}>Annuler</button>}
        <button type="submit" className="btn">{libelleEnvoyer}</button>
      </div>
    </form>
  );
}
