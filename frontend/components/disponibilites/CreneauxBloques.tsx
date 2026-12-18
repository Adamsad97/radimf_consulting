"use client";

import { useState } from "react";
import FormBlocage from "@/components/disponibilites/FormBlocage";
import BoutonRetirer from "@/components/ui/BoutonRetirer";
import BoutonTri from "@/components/ui/BoutonTri";
import Pagination from "@/components/ui/Pagination";
import { useListe } from "@/components/ui/useListe";
import Vide from "@/components/ui/Vide";
import { depuisDateIso } from "@/lib/dates";
import { blocages, enregistrerBlocages, heureLisible, type Blocage } from "@/lib/disponibilites";
import { jourLong } from "@/lib/rendez-vous";

/** Créneaux ponctuellement bloqués (réunion, permanence extérieure…). */
export default function CreneauxBloques() {
  const [liste, setListe] = useState<Blocage[]>(blocages);
  // Les créneaux bloqués ne sont plus proposés aux rendez-vous.
  function changer(nouvelle: Blocage[]) {
    setListe(nouvelle);
    enregistrerBlocages(nouvelle);
  }
  const listeTriee = useListe(liste, { parPage: 5, dateDe: (blocage) => `${blocage.date}T${blocage.debut}`, aVenir: true });

  return (
    <>
      <BoutonTri {...listeTriee.tri} />
      {listeTriee.visibles.length > 0 ? (
        <ul key={listeTriee.cle} className="files liste-paginee">
          {listeTriee.visibles.map((blocage) => {
            const libelle = `${jourLong(depuisDateIso(blocage.date))}, ${heureLisible(blocage.debut)} – ${heureLisible(blocage.fin)}`;
            return (
              <li key={blocage.id} className="file">
                <span className="file-infos">
                  <span className="file-name first-letter-majuscule">{libelle}</span>
                  <span className="file-meta">{blocage.motif}</span>
                </span>
                <BoutonRetirer
                  description={`le créneau bloqué du ${libelle}`}
                  onClick={() => changer(liste.filter((blocageDeLaListe) => blocageDeLaListe.id !== blocage.id))}
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <Vide>Aucun créneau bloqué.</Vide>
      )}
      <Pagination {...listeTriee.pagination} libelle="créneaux bloqués" />
      {/* TODO : enregistrer les créneaux bloqués via l'API. */}
      <FormBlocage onAjouter={(blocage) => changer([...liste, blocage])} />
    </>
  );
}
