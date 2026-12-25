"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId } from "react";
import { useBeneficiarySearch } from "@/components/beneficiaries/useBeneficiarySearch";
import Pictogramme from "@/components/icones/Pictogramme";
import Message from "@/components/ui/Message";
import { MINIMUM_SEARCH_LENGTH, type Beneficiary } from "@/lib/beneficiaries";
import { rememberPrefill } from "@/lib/new-beneficiary-prefill";
import { formatPhoneNumber, getFullName, type PersonName } from "@/lib/person";

/** Au-delà, il faut préciser la recherche. */
const MAXIMUM_RESULT_COUNT = 8;

type Props = {
  isRequired?: boolean;
  newBeneficiaryPath?: string;
  /** Page ouverte par un résultat : par défaut, la fiche de l'espace agent. */
  getResultPath?: (beneficiary: Beneficiary) => string;
  /** Choix d'une personne sans quitter la page : remplace les liens et la page de création ; sans `onCreate`, seule une personne déjà suivie se choisit. */
  selection?: { chosenBeneficiary: Beneficiary | null; onChoose: (beneficiary: Beneficiary) => void; onCreate?: (name: PersonName) => void };
};

/** Recherche d'un bénéficiaire, avec création d'une fiche. Aucun nom n'est affiché avant la recherche. */
export default function BeneficiarySearch({
  isRequired = true, newBeneficiaryPath = "/espace-pro/beneficiaires/nouveau", getResultPath = ({ id }) => `/espace-pro/beneficiaires/${id}`,
  selection,
}: Props) {
  const router = useRouter();
  const searchId = useId();
  const { filters, change, page, error, isUpToDate, isTextLongEnough } = useBeneficiarySearch(MAXIMUM_RESULT_COUNT, { mustHaveText: true });
  const searchedText = filters.search.trim();
  const hasNoResult = isUpToDate && page?.totalCount === 0;
  // Avant toute recherche, la personne déjà choisie reste affichée.
  const results = page?.beneficiaries ?? (selection?.chosenBeneficiary && !isTextLongEnough ? [selection.chosenBeneficiary] : []);
  const remainingCount = page ? page.totalCount - page.beneficiaries.length : 0;

  // « Samir Traoré » → prénom « Samir », nom « Traoré » ; pas de pré-remplissage pour un numéro de dossier.
  const isName = isTextLongEnough && !/\d/.test(searchedText);
  const [firstName = "", ...lastNameWords] = isName ? searchedText.split(/\s+/) : [];

  return (
    <div className="recherche">
      <label htmlFor={searchId} className="recherche-label">
        Rechercher un bénéficiaire
        {isRequired && <span className="required" aria-hidden="true">*</span>}
      </label>
      <input id={searchId} type="search" className="recherche-champ" placeholder="Nom, prénom ou numéro de dossier"
        value={filters.search} onChange={(event) => change({ search: event.target.value })} />

      {error && <Message type="alerte">{error}</Message>}
      {!isTextLongEnough && <p className="hint">Saisissez au moins {MINIMUM_SEARCH_LENGTH} caractères : nom, prénom ou numéro de dossier.</p>}
      {isTextLongEnough && !isUpToDate && !page?.totalCount && <p className="hint" role="status">Recherche…</p>}
      {hasNoResult && <p className="hint" role="status">Aucun bénéficiaire ne correspond à « {searchedText} ».</p>}
      {results.length > 0 && (
        <ul className="recherche-resultats" aria-label="Bénéficiaires trouvés">
          {results.map((beneficiary) => {
            const isChosen = beneficiary.id === selection?.chosenBeneficiary?.id;
            const content = (
              <>
                <span className="recherche-nom">
                  {isChosen && <Pictogramme nom="coche" className="icon icon-en-ligne" />}
                  {getFullName(beneficiary)}
                </span>
                <span className="file-meta">
                  {[beneficiary.latestCaseFileReference && `Dossier ${beneficiary.latestCaseFileReference}`, beneficiary.phoneNumber && formatPhoneNumber(beneficiary.phoneNumber)]
                    .filter(Boolean).join(" · ")}
                </span>
              </>
            );
            return (
              <li key={beneficiary.id}>
                {selection ? (
                  <button type="button" className={isChosen ? "recherche-resultat recherche-resultat-choisi" : "recherche-resultat"}
                    aria-pressed={isChosen} onClick={() => selection.onChoose(beneficiary)}>
                    {content}
                  </button>
                ) : (
                  <Link href={getResultPath(beneficiary)} className="recherche-resultat">{content}</Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {remainingCount > 0 && (
        <p className="hint" role="status">
          {remainingCount > 1 ? `${remainingCount} autres bénéficiaires correspondent` : "1 autre bénéficiaire correspond"} : précisez votre recherche.
        </p>
      )}

      {(!selection || selection.onCreate) && (
        <button type="button" className="file-action recherche-nouveau"
          onClick={() => {
            const name = { firstName, lastName: lastNameWords.join(" ") };
            if (selection) return selection.onCreate?.(name);
            rememberPrefill(name);
            router.push(newBeneficiaryPath);
          }}>
          {isName && hasNoResult ? `+ Créer « ${searchedText} » comme nouveau bénéficiaire` : "+ Nouveau bénéficiaire"}
        </button>
      )}
    </div>
  );
}
