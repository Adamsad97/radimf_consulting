"use client";

import { useState } from "react";
import FiltresJournal, { type Filtres } from "@/components/admin/FiltresJournal";
import ListeJournal from "@/components/admin/ListeJournal";
import IconeTelechargement from "@/components/icones/IconeTelechargement";
import BoutonTri from "@/components/ui/BoutonTri";
import Pagination from "@/components/ui/Pagination";
import Vide from "@/components/ui/Vide";
import { telechargerCsv } from "@/lib/telechargement";
import { ajouterJours, versDateIso } from "@/lib/dates";
import { auteursJournal, libellesPublicJournal, libellesTypeAction, lireJournal, publicDe, type EntreeJournal, type PublicJournal } from "@/lib/journal";
import { normaliser } from "@/lib/texte";
import { useListe } from "@/components/ui/useListe";

/** Nombre d'actions affichées par page. */
const PAR_PAGE = 5;

const filtresInitiaux: Filtres = { auteur: "", type: "", periode: "30j", recherche: "" };

/** Export des entrées affichées (filtres et ordre appliqués). */
function exporterCsv(entrees: EntreeJournal[], publicJournal: PublicJournal) {
  telechargerCsv(`journal-activite-${publicJournal}-radimf.csv`, [
    ["Date", "Heure", "Personne", "Type", "Action", "Objet"],
    ...entrees.map((entree) => [entree.quand.slice(0, 10), entree.quand.slice(11, 16), entree.auteur, libellesTypeAction[entree.type], entree.action, entree.objet ?? ""]),
  ]);
}

/**
 * Journal d'activité, en lecture seule : un onglet pour le personnel (et les actions automatiques),
 * un autre pour les bénéficiaires, jamais mélangés ; filtres, entrées par jour, export.
 * `maintenant` (ISO) est fourni par le serveur à chaque visite.
 */
export default function Journal({ maintenant }: { maintenant: string }) {
  const [publicJournal, setPublicJournal] = useState<PublicJournal>("personnel");
  const [filtres, setFiltres] = useState<Filtres>(filtresInitiaux);
  const entreesDuPublic = lireJournal().filter((entree) => publicDe(entree) === publicJournal);
  const jour = new Date(maintenant);
  const aujourdhui = versDateIso(jour);
  const limite = filtres.periode === "tout" ? "" : versDateIso(ajouterJours(jour, filtres.periode === "7j" ? -6 : -29));
  const terme = normaliser(filtres.recherche);

  const filtrees = entreesDuPublic.filter(
    (entree) =>
      (!filtres.auteur || entree.auteur === filtres.auteur) &&
      (!filtres.type || entree.type === filtres.type) &&
      entree.quand.slice(0, 10) >= limite &&
      (!terme || normaliser(`${entree.action} ${entree.objet ?? ""} ${entree.auteur}`).includes(terme)),
  );
  // L'ordre choisi vaut pour la liste, les pages et l'export.
  const liste = useListe(filtrees, { parPage: PAR_PAGE, dateDe: (entree) => entree.quand });
  const resultats = liste.triees;

  return (
    <>
      <div className="onglets" role="tablist" aria-label="Activité de qui ?">
        {(["personnel", "beneficiaires"] as const).map((ongletPossible) => (
          <button key={ongletPossible} type="button" role="tab" aria-selected={publicJournal === ongletPossible}
            className={publicJournal === ongletPossible ? "onglet onglet-actif bouton-lien" : "onglet bouton-lien"}
            onClick={() => { setPublicJournal(ongletPossible); setFiltres(filtresInitiaux); liste.reinitialiser(); }}>
            {libellesPublicJournal[ongletPossible]} ({lireJournal().filter((entree) => publicDe(entree) === ongletPossible).length})
          </button>
        ))}
      </div>

      <div className="journal-outils">
        <FiltresJournal filtres={filtres} auteurs={auteursJournal(entreesDuPublic)}
          onChange={(nouveauxFiltres) => { setFiltres(nouveauxFiltres); liste.allerA(1); }} />

        <div className="journal-entete">
          <p className="hint" role="status">
            {resultats.length > 1 ? `${resultats.length} actions` : `${resultats.length} action`}
          </p>
          <BoutonTri {...liste.tri} />
          <button type="button" className="file-action" disabled={resultats.length === 0} onClick={() => exporterCsv(resultats, publicJournal)}>
            <IconeTelechargement />
            Exporter (CSV)
          </button>
        </div>
      </div>

      {resultats.length > 0 ? (
        <>
          <ListeJournal entrees={liste.visibles} terme={terme} aujourdhui={aujourdhui}
            hier={versDateIso(ajouterJours(jour, -1))} />
          <Pagination {...liste.pagination} libelle="actions" />
        </>
      ) : (
        <Vide>Aucune action ne correspond à ces filtres.</Vide>
      )}
    </>
  );
}
