"use client";

import Link from "next/link";
import { useState } from "react";
import FormFermeture from "@/components/admin/FormFermeture";
import BoutonRetirer from "@/components/ui/BoutonRetirer";
import BoutonTri from "@/components/ui/BoutonTri";
import Message from "@/components/ui/Message";
import Pagination from "@/components/ui/Pagination";
import { useListe } from "@/components/ui/useListe";
import Vide from "@/components/ui/Vide";
import { rdvsDeLAgent } from "@/lib/agenda";
import { depuisDateIso } from "@/lib/dates";
import { joursFeries, listeFermetures, nouvelIdFermeture, type Fermeture } from "@/lib/fermetures";
import { jourLong } from "@/lib/rendez-vous";

function libellePeriode(fermeture: Fermeture): string {
  return fermeture.du === fermeture.au
    ? jourLong(depuisDateIso(fermeture.du))
    : `du ${jourLong(depuisDateIso(fermeture.du))} au ${jourLong(depuisDateIso(fermeture.au))}`;
}

/** Rendez-vous confirmés déjà pris pendant une fermeture (à déplacer). */
function rdvsPendant(fermeture: Fermeture): number {
  return rdvsDeLAgent().filter((rdv) => rdv.statut === "confirme" && fermeture.du <= rdv.date && rdv.date <= fermeture.au).length;
}

/**
 * Fermetures exceptionnelles : jours fériés et fermetures ponctuelles.
 * `annee` : année en cours (fournie par le serveur), pour proposer ses jours fériés et ceux de la suivante.
 * Aucune modification réelle tant que le back-end n'est pas branché.
 */
export default function Fermetures({ annee }: { annee: number }) {
  const [liste, setListe] = useState<Fermeture[]>(listeFermetures);
  const [retour, setRetour] = useState<string | null>(null);
  const listeTriee = useListe(liste, { parPage: 5, dateDe: (fermeture) => fermeture.du, aVenir: true });

  function ajouterFeries(anneeChoisie: number) {
    // TODO : enregistrer via l'API. Les jours déjà fermés ne sont pas ajoutés deux fois.
    const nouveaux = joursFeries(anneeChoisie).filter((jourFerie) => !liste.some((fermeture) => fermeture.du <= jourFerie.date && jourFerie.date <= fermeture.au));
    setListe((listePrecedente) => [...listePrecedente, ...nouveaux.map((jourFerie) => ({ id: nouvelIdFermeture(), du: jourFerie.date, au: jourFerie.date, motif: jourFerie.motif }))]);
    setRetour(
      nouveaux.length > 0
        ? `${nouveaux.length} jour${nouveaux.length > 1 ? "s" : ""} férié${nouveaux.length > 1 ? "s" : ""} ${anneeChoisie} ajouté${nouveaux.length > 1 ? "s" : ""}.`
        : `Les jours fériés ${anneeChoisie} sont déjà tous fermés.`,
    );
  }

  return (
    <>
      {retour && <Message type="succes">{retour}</Message>}
      <div className="booking-actions">
        {[annee, annee + 1].map((anneeProposee) => (
          <button key={anneeProposee} type="button" className="btn btn-outline" onClick={() => ajouterFeries(anneeProposee)}>
            + Jours fériés {anneeProposee}
          </button>
        ))}
      </div>

      <BoutonTri {...listeTriee.tri} />
      {listeTriee.visibles.length > 0 ? (
        <ul key={listeTriee.cle} className="files liste-paginee">
          {listeTriee.visibles.map((fermeture) => {
            const nombre = rdvsPendant(fermeture);
            return (
              <li key={fermeture.id} className="file fermeture">
                <span className="file-infos">
                  <span className="file-name">{fermeture.motif}</span>
                  <span className="file-meta">{libellePeriode(fermeture)}</span>
                  {nombre > 0 && (
                    <span className="piece-motif">
                      {nombre > 1 ? `${nombre} rendez-vous déjà pris` : "1 rendez-vous déjà pris"} : à déplacer depuis{" "}
                      <Link href="/espace-admin/agendas">les agendas des agents</Link>.
                    </span>
                  )}
                </span>
                <BoutonRetirer description={`la fermeture « ${fermeture.motif} »`}
                  onClick={() => {
                    setListe((listePrecedente) => listePrecedente.filter((fermetureDeLaListe) => fermetureDeLaListe.id !== fermeture.id));
                    setRetour(`La fermeture « ${fermeture.motif} » a été retirée.`);
                  }} />
              </li>
            );
          })}
        </ul>
      ) : (
        <Vide>Aucune fermeture prévue.</Vide>
      )}
      <Pagination {...listeTriee.pagination} libelle="fermetures" />

      <h3>Ajouter une fermeture</h3>
      <FormFermeture onAjouter={(nouvelleFermeture) => {
        // TODO : enregistrer via l'API ; les agents concernés sont prévenus.
        setListe((listePrecedente) => [...listePrecedente, nouvelleFermeture]);
        setRetour(`La fermeture « ${nouvelleFermeture.motif} » a été ajoutée.`);
      }} />
    </>
  );
}
