"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId } from "react";
import { useBeneficiarySearch } from "@/components/beneficiaries/useBeneficiarySearch";
import Message from "@/components/ui/Message";
import { MINIMUM_SEARCH_LENGTH, type Beneficiary } from "@/lib/beneficiaries";
import { rememberPrefill } from "@/lib/new-beneficiary-prefill";
import { formatPhoneNumber, getFullName } from "@/lib/person";

/** Au-delà, il faut préciser la recherche. */
const MAXIMUM_RESULT_COUNT = 8;

type Props = {
  isRequired?: boolean;
  newBeneficiaryPath?: string;
  /** Page ouverte par un résultat : par défaut, la fiche de l'espace agent. */
  getResultPath?: (beneficiary: Beneficiary) => string;
};

/** Recherche d'un bénéficiaire, avec création d'une fiche. Aucun nom n'est affiché avant la recherche. */
export default function BeneficiarySearch({
  isRequired = true, newBeneficiaryPath = "/espace-pro/beneficiaires/nouveau", getResultPath = ({ id }) => `/espace-pro/beneficiaires/${id}`,
}: Props) {
  const router = useRouter();
  const searchId = useId();
  const { filters, change, page, error, isUpToDate, isTextLongEnough } = useBeneficiarySearch(MAXIMUM_RESULT_COUNT, { mustHaveText: true });
  const searchedText = filters.search.trim();
  const hasNoResult = isUpToDate && page?.totalCount === 0;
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
      {page && page.totalCount > 0 && (
        <ul className="recherche-resultats" aria-label="Bénéficiaires trouvés">
          {page.beneficiaries.map((beneficiary) => (
            <li key={beneficiary.id}>
              <Link href={getResultPath(beneficiary)} className="recherche-resultat">
                <span className="recherche-nom">{getFullName(beneficiary)}</span>
                <span className="file-meta">
                  {[beneficiary.latestCaseFileReference && `Dossier ${beneficiary.latestCaseFileReference}`, beneficiary.phoneNumber && formatPhoneNumber(beneficiary.phoneNumber)]
                    .filter(Boolean).join(" · ")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {remainingCount > 0 && (
        <p className="hint" role="status">
          {remainingCount > 1 ? `${remainingCount} autres bénéficiaires correspondent` : "1 autre bénéficiaire correspond"} : précisez votre recherche.
        </p>
      )}

      <button type="button" className="file-action recherche-nouveau"
        onClick={() => {
          rememberPrefill({ firstName, lastName: lastNameWords.join(" ") });
          router.push(newBeneficiaryPath);
        }}>
        {isName && hasNoResult ? `+ Créer « ${searchedText} » comme nouveau bénéficiaire` : "+ Nouveau bénéficiaire"}
      </button>
    </div>
  );
}
