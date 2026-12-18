"use client";

import { useState, type FormEvent } from "react";
import ChampsCoordonnees from "@/components/formulaires/ChampsCoordonnees";
import Champ from "@/components/ui/Champ";
import Message from "@/components/ui/Message";
import { aDesErreurs, erreursFormat } from "@/lib/validation";

const objets = [
  "Demande d'information",
  "Demande de rendez-vous",
  "Partenariat",
  "Demande de devis",
  "Autre",
];

/**
 * Formulaire de contact.
 * Aucun envoi réel tant que le back-end n'est pas branché :
 * le message de démonstration évite de faire croire qu'un message est parti.
 */
export default function ContactForm() {
  const [erreursChamps, setErreursChamps] = useState<ReturnType<typeof erreursFormat>>();
  const [erreur, setErreur] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const donnees = new FormData(event.currentTarget);
    const lire = (nom: string) => String(donnees.get(nom) ?? "").trim();
    const coordonnees = { nom: lire("nom"), prenoms: lire("prenoms"), email: lire("email"), telephone: lire("telephone") };
    if (Object.values(coordonnees).some((value) => !value) || !lire("message")) {
      return setErreur("Tous les champs marqués d'un astérisque sont obligatoires.");
    }
    const formats = erreursFormat(coordonnees);
    setErreursChamps(formats);
    if (aDesErreurs(formats)) return setErreur("Corrigez les champs signalés en rouge.");
    setErreur(null);
    // TODO : envoyer le message à l'API une fois le back-end disponible.
    alert("Démonstration uniquement : aucun message n’a été envoyé.");
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <ChampsCoordonnees prefixe="contact" erreurs={erreursChamps} />
      <Champ id="contact-objet" label="Objet" requis>
        <select id="contact-objet" name="objet" required>
          {objets.map((objet) => (
            <option key={objet}>{objet}</option>
          ))}
        </select>
      </Champ>
      <Champ id="contact-message" label="Message" requis>
        <textarea
          id="contact-message"
          name="message"
          required
          placeholder="Expliquez brièvement votre demande"
        />
      </Champ>
      {erreur && <Message type="erreur">{erreur}</Message>}
      <button type="submit" className="btn">
        Envoyer
      </button>
    </form>
  );
}
