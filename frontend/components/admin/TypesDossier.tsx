"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Message from "@/components/ui/Message";
import Vide from "@/components/ui/Vide";
import { useTypesDossier } from "@/lib/types-dossier-memoire";

/** Types de dossier et nombre d'étapes ; chaque type s'ouvre sur sa propre page. */
export default function TypesDossier() {
  const parametres = useSearchParams();
  const types = useTypesDossier();
  const message =
    (parametres.get("ajoute") && `Le type « ${parametres.get("ajoute")} » a été créé.`) ||
    (parametres.get("enregistre") && `Les étapes de « ${parametres.get("enregistre")} » ont été enregistrées.`) ||
    (parametres.get("retire") && `Le type « ${parametres.get("retire")} » a été retiré.`);

  return (
    <>
      {message && <Message type="succes">{message}</Message>}
      <div className="booking-actions">
        <Link href="/espace-admin/parametrage/etapes/nouveau" className="btn">
          + Ajouter un type de dossier
        </Link>
      </div>
      {types.length > 0 ? (
        <ul className="demandes">
          {types.map((type) => (
            <li key={type.id} className="demande">
              <span className="file-infos">
                <span className="file-name">{type.nom}</span>
                <span className="file-meta">
                  {type.etapes.length} étape{type.etapes.length > 1 ? "s" : ""} : {type.etapes.map((etape) => etape.titre).join(" → ")}
                  {" · "}
                  {texteNombrePieces(type.etapes.reduce((cumul, etape) => cumul + etape.pieces.length, 0))}
                </span>
              </span>
              <Link href={`/espace-admin/parametrage/etapes/${type.id}`} className="file-action">
                Modifier les étapes
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Vide>Aucun type de dossier.</Vide>
      )}
    </>
  );
}

function texteNombrePieces(nombrePieces: number): string {
  if (nombrePieces === 0) return "aucune pièce prévue";
  return nombrePieces > 1 ? `${nombrePieces} pièces attendues` : "1 pièce attendue";
}
