import type { ReactNode } from "react";

type Props = {
  /** Petit titre au-dessus du titre principal. */
  surtitre: string;
  titre: string;
  /** Texte d'introduction (facultatif). */
  children?: ReactNode;
};

/** Bandeau vert de titre des pages intérieures. */
export default function Bandeau({ surtitre, titre, children }: Props) {
  return (
    <div className="pagehead">
      <div className="wrap">
        <div className="eyebrow">{surtitre}</div>
        <h1>{titre}</h1>
        {children && <p>{children}</p>}
      </div>
    </div>
  );
}
