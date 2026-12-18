import Link from "next/link";
import IconeTableau, { type NomIcone } from "@/components/icones/IconeTableau";

type Chiffre = {
  valeur: string | number;
  libelle: string;
  href: string;
  icone: NomIcone;
  /** Ligne sous le libellé : évolution (avec flèche) ou simple précision. */
  evolution?: { texte: string; sens?: "hausse" | "baisse" | "stable" };
};

const fleches = { hausse: "↑", baisse: "↓", stable: "=" };

/** Indicateurs clés côte à côte : icône, valeur, libellé et évolution. */
export default function BandeauChiffres({ chiffres }: { chiffres: Chiffre[] }) {
  return (
    <ul className="chiffres">
      {chiffres.map((chiffre) => (
        <li key={chiffre.libelle}>
          <Link href={chiffre.href} className="chiffre">
            <span className="chiffre-icone">
              <IconeTableau nom={chiffre.icone} className="chiffre-icone-trace" />
            </span>
            <span className="chiffre-valeur">{chiffre.valeur}</span>
            <span className="chiffre-libelle">{chiffre.libelle}</span>
            {chiffre.evolution && (
              <span className="chiffre-evolution">
                {chiffre.evolution.sens && <span aria-hidden="true">{fleches[chiffre.evolution.sens]} </span>}
                {chiffre.evolution.texte}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
