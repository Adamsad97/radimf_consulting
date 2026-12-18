import type { ReactNode } from "react";

/** Section d'écran : titre, phrase d'aide (à quoi elle sert) et contenu. */
export default function Section({
  titre,
  aide,
  children,
}: {
  titre: string;
  aide?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="bloc">
      <h3 className="bloc-titre">{titre}</h3>
      {aide && <p className="hint bloc-aide">{aide}</p>}
      {children}
    </section>
  );
}
