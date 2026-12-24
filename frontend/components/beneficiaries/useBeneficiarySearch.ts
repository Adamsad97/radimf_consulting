"use client";

import { useEffect, useState } from "react";
import { searchBeneficiaries } from "@/app/actions/beneficiaries";
import { MINIMUM_SEARCH_LENGTH, type BeneficiaryFilters, type BeneficiaryPage } from "@/lib/beneficiaries";

const TYPING_DELAY_IN_MILLISECONDS = 300;

/**
 * Recherche faite par l'API, page par page : seuls les bénéficiaires affichés arrivent dans le navigateur.
 * `mustHaveText` : rien n'est cherché, ni affiché, tant que le texte est trop court.
 */
export function useBeneficiarySearch(pageSize: number, { mustHaveText = false } = {}) {
  const [filters, setFilters] = useState<BeneficiaryFilters>({ search: "", referentAgentId: "", situation: "", page: 1, pageSize });
  const [answer, setAnswer] = useState<{ filters: BeneficiaryFilters; page: BeneficiaryPage | null; error: string | null } | null>(null);
  const isTextLongEnough = filters.search.trim().length >= MINIMUM_SEARCH_LENGTH;
  const isEnabled = isTextLongEnough || !mustHaveText;

  // Relancée aussi au retour sur la page : une fiche a pu changer entre-temps.
  useEffect(() => {
    if (!isEnabled) return;
    let isOutdated = false;
    const timer = setTimeout(async () => {
      const result = await searchBeneficiaries(filters);
      if (!isOutdated) setAnswer({ filters, page: result.error === null ? result.data : null, error: result.error });
    }, filters.search ? TYPING_DELAY_IN_MILLISECONDS : 0);
    return () => { isOutdated = true; clearTimeout(timer); };
  }, [filters, isEnabled]);

  return {
    filters,
    isTextLongEnough,
    /** Un changement de filtre ramène à la première page. */
    change: (changes: Partial<BeneficiaryFilters>) => setFilters((previousFilters) => ({ ...previousFilters, page: 1, ...changes })),
    /** Dernière page reçue ; elle reste affichée pendant la recherche suivante. */
    page: isEnabled ? (answer?.page ?? null) : null,
    error: isEnabled ? (answer?.error ?? null) : null,
    /** Faux pendant une recherche : la page affichée ne correspond pas encore aux filtres. */
    isUpToDate: answer?.filters === filters,
  };
}
