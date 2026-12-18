"use client";

import { useId, useState } from "react";
import BoutonTri from "@/components/ui/BoutonTri";
import BlocTableau from "@/components/ui/BlocTableau";
import Pagination from "@/components/ui/Pagination";
import { depuisDateIso } from "@/lib/dates";
import { libellesTypeAction } from "@/lib/journal";
import type { EntreeActivite } from "@/lib/tableau-de-bord";
import { useListe } from "@/components/ui/useListe";

const PAR_PAGE = 5;

/** Regroupe les entrées consécutives d'un même jour. */
function parJour(entrees: EntreeActivite[]) {
  const jours: { jour: string; entrees: EntreeActivite[] }[] = [];
  for (const entree of entrees) {
    const dernier = jours[jours.length - 1];
    if (dernier?.jour === entree.jour) dernier.entrees.push(entree);
    else jours.push({ jour: entree.jour, entrees: [entree] });
  }
  return jours;
}

const formatDate = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

type Props = { entrees: EntreeActivite[]; /** AAAA-MM-JJ : pas de date future dans le filtre. */ aujourdhui: string };

/**
 * Activité récente : fil chronologique par jour, 5 actions à la fois (précédentes / suivantes),
 * avec un filtre pour n'afficher qu'une date.
 */
export default function FilActivite({ entrees, aujourdhui }: Props) {
  const idDate = useId();
  const [date, setDate] = useState("");
  const liste = useListe(date ? entrees.filter((entree) => entree.date === date) : entrees, { parPage: PAR_PAGE, dateDe: (entree) => entree.quand });

  function choisirDate(valeur: string) {
    setDate(valeur);
    liste.allerA(1);
  }

  return (
    <BlocTableau titre="Activité récente" ton="creme">
      <div className="activite-filtre">
        <label htmlFor={idDate}>Afficher le</label>
        <input id={idDate} type="date" max={aujourdhui} value={date} onChange={(evenement) => choisirDate(evenement.target.value)} />
        {date && (
          <button type="button" className="file-action" onClick={() => choisirDate("")}>
            Toutes les dates
          </button>
        )}
        <BoutonTri {...liste.tri} />
      </div>
      {liste.triees.length === 0 ? (
        <p className="liste-tableau-vide">
          {date ? `Aucune action enregistrée le ${formatDate.format(depuisDateIso(date))}.` : "Aucune activité récente."}
        </p>
      ) : (
        <>
          <div className="activite">
            {parJour(liste.visibles).map((journee) => (
              <section key={`${liste.cle}-${journee.jour}`} aria-label={journee.jour}>
                <h4 className="activite-jour">{journee.jour}</h4>
                <ol className="activite-liste">
                  {journee.entrees.map((entree) => (
                    <li key={entree.id} className="activite-entree">
                      <span className={`activite-auteur-pastille activite-role-${entree.role}`} aria-hidden="true">
                        {entree.initiales}
                      </span>
                      <span className="activite-contenu">
                        <span className="activite-tete">
                          <span className="activite-auteur">{entree.auteur}</span>
                          <span className="activite-type">{libellesTypeAction[entree.type]}</span>
                          <span className="activite-heure">{entree.heure}</span>
                        </span>
                        <span className="activite-action">{entree.action}</span>
                        {entree.objet && <span className="activite-objet">{entree.objet}</span>}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
          <Pagination compacte {...liste.pagination} libelle="actions" />
        </>
      )}
    </BlocTableau>
  );
}
