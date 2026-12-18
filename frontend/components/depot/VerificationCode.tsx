"use client";

import { useState, type FormEvent } from "react";
import Champ from "@/components/ui/Champ";
import Message from "@/components/ui/Message";

/** Saisie du code de vérification à 6 chiffres reçu par e-mail. */
export default function VerificationCode({
  destinataire,
  onValide,
}: {
  /** Adresse e-mail masquée qui a reçu le code. */
  destinataire?: string;
  onValide: () => void;
}) {
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  function valider(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setErreur("Saisissez le code à 6 chiffres reçu par e-mail.");
      return;
    }
    // TODO : vérifier le code auprès de l'API une fois le back-end disponible.
    onValide();
  }

  function renvoyer() {
    // TODO : demander un nouveau code à l'API.
    setErreur(null);
    setInfo(`Un nouveau code a été envoyé à ${destinataire}.`);
  }

  return (
    <form className="code-step" onSubmit={valider} noValidate>
      <h2>Vérification</h2>
      <p>
        Pour votre sécurité, un code à 6 chiffres a été envoyé par e-mail à{" "}
        <strong>{destinataire}</strong>.
      </p>
      <Champ id="code-verification" label="Code de vérification" requis className="field-code">
        <input
          id="code-verification"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="••••••"
          value={code}
          onChange={(evenement) => {
            setCode(evenement.target.value.replace(/\D/g, ""));
            setErreur(null);
          }}
        />
      </Champ>
      {erreur && <Message type="erreur">{erreur}</Message>}
      {info && <Message type="info">{info}</Message>}
      <button type="submit" className="btn">
        Valider le code
      </button>
      <button type="button" className="btn btn-outline" onClick={renvoyer}>
        Renvoyer le code
      </button>
    </form>
  );
}
