"use client";

import { useState, type CSSProperties } from "react";
import IconeTri from "@/components/icones/IconeTri";
import Pagination from "@/components/ui/Pagination";
import { useListe } from "@/components/ui/useListe";
import { libellesEtat } from "@/lib/comptes";
import type { ChargeAgent } from "@/lib/statistiques";
import { initiales } from "@/lib/texte";

type Colonne = "beneficiaires" | "rendezVous" | "dossiers";
type Sens = "decroissant" | "croissant";

const colonnes: { cle: Colonne; libelle: string }[] = [
  { cle: "beneficiaires", libelle: "Bénéficiaires" },
  { cle: "rendezVous", libelle: "Rendez-vous" },
  { cle: "dossiers", libelle: "Dossiers en cours" },
];

/**
 * Charge des agents : tri par colonne (du plus chargé au moins chargé, un second clic inverse),
 * jauge dans chaque case pour comparer d'un coup d'œil, 5 agents par page.
 */
export default function ChargeAgents({ agents }: { agents: ChargeAgent[] }) {
  const [tri, setTri] = useState<{ colonne: Colonne; sens: Sens }>({ colonne: "beneficiaires", sens: "decroissant" });
  const liste = useListe(
    [...agents].sort((premier, second) => (tri.sens === "decroissant" ? -1 : 1) * (premier[tri.colonne] - second[tri.colonne])),
    { parPage: 5 },
  );
  const maximum = (colonne: Colonne) => Math.max(1, ...agents.map((agent) => agent[colonne]));

  function trierPar(colonne: Colonne) {
    setTri({ colonne, sens: tri.colonne === colonne && tri.sens === "decroissant" ? "croissant" : "decroissant" });
    liste.allerA(1);
  }

  return (
    <>
      <div className="tableau-defilant">
        <table className="tableau-stats tableau-charge">
          <thead>
            <tr>
              <th scope="col">Agent</th>
              {colonnes.map(({ cle, libelle }) => (
                <th key={cle} scope="col" aria-sort={tri.colonne === cle ? (tri.sens === "decroissant" ? "descending" : "ascending") : "none"}>
                  <button type="button" className={tri.colonne === cle ? "tri-colonne tri-colonne-actif" : "tri-colonne"}
                    onClick={() => trierPar(cle)} title={`Trier par ${libelle.toLowerCase()}`}>
                    {libelle}
                    <IconeTri sens={tri.colonne === cle ? tri.sens : "decroissant"} />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody key={`${tri.colonne}-${tri.sens}-${liste.cle}`} className="liste-paginee">
            {liste.visibles.map((agent) => (
              <tr key={agent.nom}>
                <th scope="row">
                  <span className="charge-agent">
                    <span className="charge-initiales" aria-hidden="true">{initiales(agent.nom)}</span>
                    {agent.nom}
                    {agent.etat !== "actif" && <span className="pill pill-a-faire">{libellesEtat[agent.etat]}</span>}
                  </span>
                </th>
                {colonnes.map(({ cle }) => (
                  <td key={cle}>
                    <span className="charge-valeur">
                      <span className="charge-jauge" aria-hidden="true">
                        <span className="charge-jauge-remplie" style={{ "--part": `${(agent[cle] / maximum(cle)) * 100}%` } as CSSProperties} />
                      </span>
                      {agent[cle]}
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination compacte {...liste.pagination} libelle="agents" />
    </>
  );
}
