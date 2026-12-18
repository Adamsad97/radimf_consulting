import type { ReactNode } from "react";

type Props = {
  /** Identifiant du champ (relie le libellé au champ). */
  id: string;
  label: ReactNode;
  /** Affiche l'astérisque rouge des champs obligatoires. */
  requis?: boolean;
  /** Classe supplémentaire (ex. « field-code »). */
  className?: string;
  /** Le champ lui-même : <input>, <select> ou <textarea> portant le même id. */
  children: ReactNode;
};

/** Libellé + champ de formulaire, avec l'astérisque des champs obligatoires. */
export default function Champ({ id, label, requis, className, children }: Props) {
  return (
    <div className={className ? `field ${className}` : "field"}>
      <label htmlFor={id}>
        {label}
        {requis && (
          <span className="required" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
    </div>
  );
}
