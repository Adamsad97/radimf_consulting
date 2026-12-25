"use client";

import { searchBeneficiaries } from "@/app/actions/beneficiaries";
import { useApiSearch } from "@/components/ui/useApiSearch";
import { MINIMUM_SEARCH_LENGTH, type BeneficiaryFilters } from "@/lib/beneficiaries";

const hasEnoughText = ({ search }: BeneficiaryFilters) => search.trim().length >= MINIMUM_SEARCH_LENGTH;

/** Recherche de bénéficiaires. `mustHaveText` : rien n'est cherché, ni affiché, tant que le texte est trop court. */
export function useBeneficiarySearch(pageSize: number, { mustHaveText = false } = {}) {
  const search = useApiSearch(searchBeneficiaries, { search: "", referentAgentId: "", situation: "", page: 1, pageSize },
    mustHaveText ? hasEnoughText : undefined);
  return { ...search, isTextLongEnough: hasEnoughText(search.filters) };
}
