import type { ReactNode } from "react";

/** Ligne « libellé … valeur » (récapitulatifs, tableaux de bord). */
export default function LigneInfo({
  label,
  children,
}: {
  label: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mockrow">
      <span>{label}</span>
      {children}
    </div>
  );
}
