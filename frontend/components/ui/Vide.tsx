import type { ReactNode } from "react";

/** Message affiché quand une liste est vide (« Aucun… pour le moment »). */
export default function Vide({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}
