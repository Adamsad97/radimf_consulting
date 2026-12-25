"use client";

import { useEffect, useState } from "react";
import type { ActionResult } from "@/lib/action-result";

const TYPING_DELAY_IN_MILLISECONDS = 300;

/**
 * Liste filtrée par l'API, page par page : seuls les éléments affichés arrivent dans le navigateur.
 * `fetchPage` est une action serveur ; `isEnabled` à faux : rien n'est cherché ni affiché.
 */
export function useApiSearch<Filters extends { search: string; page: number }, Page>(
  fetchPage: (filters: Filters) => Promise<ActionResult<Page>>, initialFilters: Filters, isEnabled: (filters: Filters) => boolean = () => true,
) {
  const [filters, setFilters] = useState(initialFilters);
  const [readCount, setReadCount] = useState(0);
  const [answer, setAnswer] = useState<{ filters: Filters; page: Page | null; error: string | null } | null>(null);
  const isSearching = isEnabled(filters);

  // Relancée aussi au retour sur la page : un élément a pu changer entre-temps.
  useEffect(() => {
    if (!isSearching) return;
    let isOutdated = false;
    const timer = setTimeout(async () => {
      const result = await fetchPage(filters);
      if (!isOutdated) setAnswer({ filters, page: result.error === null ? result.data : null, error: result.error });
    }, filters.search ? TYPING_DELAY_IN_MILLISECONDS : 0);
    return () => { isOutdated = true; clearTimeout(timer); };
  }, [fetchPage, filters, isSearching, readCount]);

  /** Un changement de filtre ramène à la première page. */
  const change = (changes: Partial<Filters>) => setFilters((previousFilters) => ({ ...previousFilters, page: 1, ...changes }));
  /** Relit la page affichée, après une action. */
  const reload = () => setReadCount((count) => count + 1);

  return {
    filters,
    change,
    reload,
    /** Après un retrait : la page précédente si celle-ci n'affichait plus qu'un élément. */
    reloadAfterRemoval: (displayedCount: number) => {
      if (displayedCount === 1 && filters.page > 1) setFilters({ ...filters, page: filters.page - 1 });
      reload();
    },
    /** Dernière page reçue ; elle reste affichée pendant la recherche suivante. */
    page: isSearching ? (answer?.page ?? null) : null,
    error: isSearching ? (answer?.error ?? null) : null,
    /** Faux pendant une recherche : la page affichée ne correspond pas encore aux filtres. */
    isUpToDate: answer?.filters === filters,
  };
}
