"use client";

import { useId, useState, type FormEvent } from "react";
import { sendLinkCode, verifyLinkCode, type UploadAccess } from "@/app/actions/upload-links";
import Champ from "@/components/ui/Champ";
import Message from "@/components/ui/Message";

type Props = {
  token: string;
  /** Adresse e-mail masquée qui reçoit le code. */
  maskedEmail: string;
  onVerified: (access: UploadAccess) => void;
};

/** Code à 6 chiffres envoyé par e-mail à la demande : ouvrir le lien ne suffit pas à le faire partir. */
export default function LinkCodeForm({ token, maskedEmail, onVerified }: Props) {
  const codeId = useId();
  const [isCodeSent, setIsCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [information, setInformation] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  async function sendCode() {
    setIsRunning(true);
    const sendError = await sendLinkCode(token);
    if (sendError === null) {
      if (isCodeSent) setInformation(`Un nouveau code a été envoyé à ${maskedEmail}.`);
      setIsCodeSent(true);
    }
    setError(sendError);
    setIsRunning(false);
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) return setError("Saisissez le code à 6 chiffres reçu par e-mail.");
    setIsRunning(true);
    const result = await verifyLinkCode(token, code);
    setIsRunning(false);
    if (result.error === null) onVerified(result.data);
    else setError(result.error);
  }

  if (!isCodeSent) {
    return (
      <div className="code-step">
        <h2>Vérification</h2>
        <p>
          Pour votre sécurité, un code à 6 chiffres sera envoyé par e-mail à{" "}
          <strong>{maskedEmail}</strong>.
        </p>
        {error && <Message type="erreur">{error}</Message>}
        <button type="button" className="btn" disabled={isRunning} onClick={sendCode}>
          Recevoir le code
        </button>
      </div>
    );
  }
  return (
    <form className="code-step" onSubmit={verify} noValidate>
      <h2>Vérification</h2>
      <p>
        Pour votre sécurité, un code à 6 chiffres a été envoyé par e-mail à{" "}
        <strong>{maskedEmail}</strong>. Il est valable 10 minutes.
      </p>
      <Champ id={codeId} label="Code de vérification" requis className="field-code">
        <input id={codeId} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="••••••" value={code}
          onChange={(event) => { setCode(event.target.value.replace(/\D/g, "")); setError(null); }} />
      </Champ>
      {error && <Message type="erreur">{error}</Message>}
      {information && <Message type="info">{information}</Message>}
      <button type="submit" className="btn" disabled={isRunning}>
        Valider le code
      </button>
      <button type="button" className="btn btn-outline" disabled={isRunning} onClick={sendCode}>
        Renvoyer le code
      </button>
    </form>
  );
}
