"use client";

import { useId, useState, type ChangeEvent } from "react";
import IconeOeil from "@/components/icones/IconeOeil";

type Props = {
  name: string;
  label: string;
  autoComplete: "current-password" | "new-password";
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  /** Description supplémentaire lue par les lecteurs d'écran (ex. : liste des règles). */
  describedBy?: string;
};

/** Champ mot de passe avec bouton « Afficher / Masquer ». */
export default function PasswordField({ name, label, autoComplete, onChange, describedBy }: Props) {
  const inputId = useId();
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="field">
      <label htmlFor={inputId}>{label}</label>
      <div className="password-field">
        <input id={inputId} name={name} type={isVisible ? "text" : "password"} autoComplete={autoComplete} required
          aria-describedby={describedBy} onChange={onChange} />
        <button type="button" className="file-action" aria-pressed={isVisible} aria-label={`${isVisible ? "Masquer" : "Afficher"} : ${label}`}
          onClick={() => setIsVisible(!isVisible)}>
          <IconeOeil />
          <span className="file-action-label">{isVisible ? "Masquer" : "Afficher"}</span>
        </button>
      </div>
    </div>
  );
}
