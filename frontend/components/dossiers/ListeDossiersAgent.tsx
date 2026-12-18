"use client";

import { useId, useState } from "react";
import CarteDossierAgent from "@/components/dossiers/CarteDossierAgent";
import BoutonTri from "@/components/ui/BoutonTri";
import Pagination from "@/components/ui/Pagination";
import Vide from "@/components/ui/Vide";
import { dossiersDeLAgent, dossiersPartagesAvecMoi, nomResponsable } from "@/lib/dossiers-agent";
import { normaliser } from "@/lib/texte";
import { useListe } from "@/components/ui/useListe";

type Onglet = "en-cours" | "cloture" | "partages";

const libellesOnglet: Record<Onglet, string> = { "en-cours": "En cours", cloture: "Clôturés", partages: "Partagés avec moi" };

/** Dossiers de l'agent : onglets « En cours » / « Clôturés » / « Partagés avec moi » (avis demandé), et recherche. */
export default function ListeDossiersAgent() {
  const rechercheId = useId();
  const [statut, setStatut] = useState<Onglet>("en-cours");
  const [recherche, setRecherche] = useState("");
  const tous = dossiersDeLAgent();
  const partages = dossiersPartagesAvecMoi();
  const nombre = (onglet: Onglet) => (onglet === "partages" ? partages.length : tous.filter((dossier) => dossier.statut === onglet).length);
  const terme = normaliser(recherche);
  const liste = useListe(
    (statut === "partages" ? partages : tous.filter((dossier) => dossier.statut === statut)).filter((dossier) =>
      normaliser(`${dossier.reference} ${dossier.titre} ${dossier.beneficiaireNom}`).includes(terme),
    ),
    { parPage: 5, dateDe: (dossier) => dossier.ouverture },
  );

  return (
    <>
      <div className="onglets" role="tablist" aria-label="Statut des dossiers">
        {(["en-cours", "cloture", "partages"] as const).map((ongletPossible) => (
          <button
            key={ongletPossible}
            type="button"
            role="tab"
            aria-selected={statut === ongletPossible}
            className={statut === ongletPossible ? "onglet onglet-actif bouton-lien" : "onglet bouton-lien"}
            onClick={() => { setStatut(ongletPossible); liste.allerA(1); }}
          >
            {libellesOnglet[ongletPossible]} ({nombre(ongletPossible)})
          </button>
        ))}
      </div>

      <label htmlFor={rechercheId} className="recherche-label">
        Rechercher un dossier
      </label>
      <input
        id={rechercheId}
        type="search"
        className="recherche-champ"
        placeholder="Référence, démarche ou nom du bénéficiaire"
        value={recherche}
        onChange={(evenement) => { setRecherche(evenement.target.value); liste.allerA(1); }}
      />
      <BoutonTri {...liste.tri} />

      {liste.triees.length > 0 ? (
        <>
        <ul key={liste.cle} className="dossiers dossiers-agent liste-paginee">
          {liste.visibles.map((dossier) => (
            <CarteDossierAgent key={dossier.reference} dossier={dossier}
              responsable={statut === "partages" ? nomResponsable(dossier) : undefined} />
          ))}
        </ul>
        <Pagination {...liste.pagination} libelle="dossiers" />
        </>
      ) : (
        <Vide>Aucun dossier ne correspond.</Vide>
      )}
    </>
  );
}
