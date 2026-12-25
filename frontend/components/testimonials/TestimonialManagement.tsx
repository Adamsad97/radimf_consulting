"use client";

import { useState } from "react";
import { changeTestimonialVisibility, fetchTestimonials, removeTestimonial } from "@/app/actions/testimonials";
import TestimonialDialog from "@/components/testimonials/TestimonialDialog";
import TestimonialPhoto from "@/components/testimonials/TestimonialPhoto";
import BoutonRetirer from "@/components/ui/BoutonRetirer";
import DateSortButton from "@/components/ui/DateSortButton";
import Interrupteur from "@/components/ui/Interrupteur";
import Message from "@/components/ui/Message";
import Pagination from "@/components/ui/Pagination";
import { useActionFeedback } from "@/components/ui/useActionFeedback";
import { useApiSearch } from "@/components/ui/useApiSearch";
import { useConfirmation } from "@/components/ui/useConfirmation";
import Vide from "@/components/ui/Vide";
import { formatDay } from "@/lib/format-date-time";
import {
  getDisplayedName, TESTIMONIALS_PER_PAGE, testimonialSources, testimonialTabs, type StaffTestimonial, type TestimonialFilters, type TestimonialTab,
} from "@/lib/testimonials";

const initialFilters: TestimonialFilters = { tab: "all", search: "", order: "newest", page: 1 };

/** Témoignages (administration) : rendre visible ou non sur le site, corriger l'orthographe, photo facultative, ajouter, retirer. */
export default function TestimonialManagement() {
  const { filters, change, page, error, reload, reloadAfterRemoval } = useApiSearch(fetchTestimonials, initialFilters);
  const [editedTestimonial, setEditedTestimonial] = useState<StaffTestimonial | "new" | null>(null);
  const feedback = useActionFeedback();
  const confirmation = useConfirmation();
  const counts: Record<TestimonialTab, number> | null = page && { all: page.visibleCount + page.hiddenCount, visible: page.visibleCount, hidden: page.hiddenCount };

  async function changeVisibility(testimonialId: string, isVisible: boolean) {
    await feedback.run(() => changeTestimonialVisibility(testimonialId, isVisible),
      isVisible ? "Le témoignage est visible sur le site." : "Le témoignage n'est plus visible sur le site.");
    // Dans l'onglet « Visibles » ou « Non visibles », il quitte la liste.
    if (filters.tab === "all") reload();
    else reloadAfterRemoval(page?.testimonials.length ?? 0);
  }

  async function remove(testimonialId: string) {
    await feedback.run(() => removeTestimonial(testimonialId), "Le témoignage a été supprimé.");
    reloadAfterRemoval(page?.testimonials.length ?? 0);
  }

  const askToChangeVisibility = (testimonial: StaffTestimonial, isVisible: boolean) => confirmation.demander({
    titre: isVisible ? "Rendre ce témoignage visible sur le site ?" : "Masquer ce témoignage du site ?",
    texte: isVisible ? `Tous les visiteurs du site pourront le lire, signé « ${getDisplayedName(testimonial)} ».` : "Il ne s'affichera plus sur le site ; vous pourrez le rendre visible à nouveau.",
    libelleConfirmer: isVisible ? "Rendre visible" : "Masquer",
    caseAConfirmer: isVisible ? "Je confirme la publication de ce témoignage" : "Je confirme le masquage de ce témoignage",
    danger: !isVisible,
    action: () => void changeVisibility(testimonial.id, isVisible),
  });

  return (
    <>
      {feedback.message}
      <div className="booking-actions">
        <button type="button" className="btn" onClick={() => setEditedTestimonial("new")}>+ Ajouter un témoignage reçu à l&apos;agence</button>
      </div>

      <div className="onglets section-titre" role="tablist" aria-label="Témoignages">
        {(Object.entries(testimonialTabs) as [TestimonialTab, string][]).map(([tab, label]) => (
          <button key={tab} type="button" role="tab" aria-selected={filters.tab === tab}
            className={filters.tab === tab ? "onglet onglet-actif bouton-lien" : "onglet bouton-lien"} onClick={() => change({ tab })}>
            {label}{counts && ` (${counts[tab]})`}
          </button>
        ))}
      </div>
      <DateSortButton order={filters.order} onChange={(order) => change({ order })} />

      {error && <Message type="alerte">{error}</Message>}
      {!page && !error && <Message type="info">Chargement des témoignages…</Message>}
      {page && (page.testimonials.length > 0 ? (
        <ul key={`${filters.tab}-${filters.order}-${filters.page}`} className="demandes liste-paginee">
          {page.testimonials.map((testimonial) => {
            const { id, text, originalText, context, receivedOn, source, isVisible } = testimonial;
            return (
              <li key={id} className="demande testimonial-row">
                <TestimonialPhoto {...testimonial} />
                <span className="file-infos">
                  <span className="comment-text">« {text} »</span>
                  <span className="file-meta">{getDisplayedName(testimonial)}{context && ` · ${context}`} · le {formatDay(receivedOn)}</span>
                  <span className="file-meta">{testimonialSources[source]}{text !== originalText && " · orthographe corrigée"}</span>
                </span>
                <Interrupteur libelle="Visible sur le site" actif={isVisible} etats={{ actif: "Visible", inactif: "Masqué" }} desactive={feedback.isRunning}
                  onChange={(newVisibility) => askToChangeVisibility(testimonial, newVisibility)} />
                <span className="piece-actions">
                  <button type="button" className="file-action" onClick={() => setEditedTestimonial(testimonial)}>Corriger</button>
                  <BoutonRetirer description="ce témoignage" consequence="Il sera supprimé définitivement et ne pourra plus être publié."
                    onClick={() => remove(id)} />
                </span>
              </li>
            );
          })}
        </ul>
      ) : <Vide>Aucun témoignage.</Vide>)}
      {counts && (
        <Pagination page={filters.page} parPage={TESTIMONIALS_PER_PAGE} total={counts[filters.tab]} libelle="témoignages" onPage={(newPage) => change({ page: newPage })} />
      )}

      <TestimonialDialog testimonial={editedTestimonial}
        // Relue aussi sans enregistrer : un ajout peut avoir réussi alors que sa photo était refusée.
        onClose={() => { setEditedTestimonial(null); reload(); }}
        onSaved={() => {
          if (editedTestimonial === "new") {
            feedback.showSuccess("Le témoignage est ajouté, non visible : rendez-le visible quand il est prêt.");
            change({ tab: "all" });
          } else feedback.showSuccess("Le témoignage a été corrigé.");
          setEditedTestimonial(null);
          reload();
        }} />
      {confirmation.fenetre}
    </>
  );
}
