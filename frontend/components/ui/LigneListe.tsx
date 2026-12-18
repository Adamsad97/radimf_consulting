import Link from "next/link";
import type { CSSProperties } from "react";
import BlocTableau, { type Ton } from "@/components/ui/BlocTableau";
import type { Ligne } from "@/lib/tableau-de-bord";

type Props = { titre: string; ton?: Ton; lignes: Ligne[]; vide: string; lien?: { href: string; libelle: string } };

/**
 * Bloc liste d'un tableau de bord : lignes compactes cliquables.
 * Une ligne peut avoir une colonne horaire ou une barre de progression.
 */
export default function LigneListe({ titre, ton, lignes, vide, lien }: Props) {
  return (
    <BlocTableau titre={titre} ton={ton} compteur={lignes.length} lien={lien}>
      {lignes.length === 0 ? (
        <p className="liste-tableau-vide">{vide}</p>
      ) : (
        <ul className="liste-legere">
          {lignes.map((ligne) => (
            <li key={ligne.id}>
              <Link href={ligne.lien.href} className="ligne-legere" aria-label={`${ligne.titre} : ${ligne.lien.libelle}`}>
                {ligne.horaire && (
                  <span className="ligne-horaire">
                    <span className="ligne-horaire-heure">{ligne.horaire.heure}</span>
                    <span>{ligne.horaire.jour}</span>
                  </span>
                )}
                <span className="file-infos">
                  <span className="ligne-legere-titre">{ligne.titre}</span>
                  {ligne.detail && <span className="file-meta">{ligne.detail}</span>}
                  {ligne.progression !== undefined && (
                    <span className="ligne-progression" aria-hidden="true">
                      <span style={{ "--part": `${Math.round(ligne.progression * 100)}%` } as CSSProperties} />
                    </span>
                  )}
                </span>
                {ligne.etiquette && <span className="pill pill-a-faire">{ligne.etiquette}</span>}
                <span className="ligne-legere-fleche" aria-hidden="true">
                  ›
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </BlocTableau>
  );
}
