"use client";

import { useId, useState, type ChangeEvent } from "react";
import IconeOeil from "@/components/icones/IconeOeil";

type Props = {
  name: string;
  label: string;
  autoComplete: "current-password" | "new-password";
  onChange?: (evenement: ChangeEvent<HTMLInputElement>) => void;
  /** Description supplémentaire lue par les lecteurs d'écran (ex. : liste des règles). */
  decritPar?: string;
};

/** Champ mot de passe avec bouton « Afficher / Masquer ». */
export default function ChampMotDePasse({ name, label, autoComplete, onChange, decritPar }: Props) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="mot-de-passe">
        <input id={id} name={name} type={visible ? "text" : "password"} autoComplete={autoComplete} required
          aria-describedby={decritPar} onChange={onChange} />
        <button type="button" className="file-action" aria-pressed={visible} aria-label={`${visible ? "Masquer" : "Afficher"} : ${label}`}
          onClick={() => setVisible(!visible)}>
          <IconeOeil />
          <span className="file-action-label">{visible ? "Masquer" : "Afficher"}</span>
        </button>
      </div>
    </div>
  );
}
