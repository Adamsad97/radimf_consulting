"use client";

import { useState } from "react";
import FormAbsence from "@/components/disponibilites/FormAbsence";
import BoutonRetirer from "@/components/ui/BoutonRetirer";
import BoutonTri from "@/components/ui/BoutonTri";
import Pagination from "@/components/ui/Pagination";
import { useListe } from "@/components/ui/useListe";
import Vide from "@/components/ui/Vide";
import { depuisDateIso } from "@/lib/dates";
import { absences, enregistrerAbsences, libelleAbsence, type Absence } from "@/lib/disponibilites";
import { jourLong } from "@/lib/rendez-vous";

/** Absences de l'agent (congés, formation…). */
export default function Absences() {
  const [liste, setListe] = useState<Absence[]>(absences);
  // Pendant une absence, plus aucun créneau n'est proposé.
  function changer(nouvelle: Absence[]) {
    setListe(nouvelle);
    enregistrerAbsences(nouvelle);
  }
  const listeTriee = useListe(liste, { parPage: 5, dateDe: (absence) => absence.du, aVenir: true });

  return (
    <>
      <p className="hint">Les rendez-vous déjà pris sur la période sont à réaffecter depuis l&apos;agenda.</p>
      <BoutonTri {...listeTriee.tri} />
      {listeTriee.visibles.length > 0 ? (
        <ul key={listeTriee.cle} className="files liste-paginee">
          {listeTriee.visibles.map((absence) => {
            const libelle = `du ${jourLong(depuisDateIso(absence.du))} au ${jourLong(depuisDateIso(absence.au))}`;
            return (
              <li key={absence.id} className="file">
                <span className="file-infos">
                  <span className="file-name">{libelleAbsence(absence)}</span>
                  <span className="file-meta">{libelle}</span>
                </span>
                <BoutonRetirer
                  description={`l'absence ${libelle}`}
                  onClick={() => changer(liste.filter((absenceDeLaListe) => absenceDeLaListe.id !== absence.id))}
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <Vide>Aucune absence prévue.</Vide>
      )}
      <Pagination {...listeTriee.pagination} libelle="absences" />
      {/* TODO : enregistrer les absences via l'API. */}
      <FormAbsence onAjouter={(absence) => changer([...liste, absence])} />
    </>
  );
}
