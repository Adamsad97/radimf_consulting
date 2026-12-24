"use client";

import { anonymizeBeneficiary, exportPersonalData } from "@/app/actions/beneficiaries";
import Message from "@/components/ui/Message";
import type { useActionFeedback } from "@/components/ui/useActionFeedback";
import { useConfirmation } from "@/components/ui/useConfirmation";
import type { Beneficiary } from "@/lib/beneficiaries";
import { formatDate } from "@/lib/format-date-time";
import { getFullName } from "@/lib/person";
import { telechargerJson } from "@/lib/telechargement";

/** Données personnelles d'un bénéficiaire (RGPD), à sa demande : les lui remettre, ou les effacer. */
export default function PersonalData({ beneficiary, feedback }: { beneficiary: Beneficiary; feedback: ReturnType<typeof useActionFeedback> }) {
  const confirmation = useConfirmation();
  const { id, anonymizedAt } = beneficiary;

  async function download() {
    const result = await exportPersonalData(id);
    if (result.error !== null) return feedback.showError(result.error);
    telechargerJson("donnees-personnelles-radimf.json", result.data);
    feedback.showSuccess("Le fichier des données personnelles a été téléchargé.");
  }

  if (anonymizedAt) {
    return (
      <Message type="info">
        Fiche anonymisée le {formatDate(anonymizedAt)} : nom et coordonnées effacés. Les dossiers et rendez-vous restent dans les
        statistiques, sans rien qui permette de reconnaître la personne.
      </Message>
    );
  }
  return (
    <>
      <p className="hint">À la demande de la personne : lui remettre ses données, ou les effacer.</p>
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={download}>Exporter ses données</button>
        <button type="button" className="btn btn-outline-danger" onClick={() => confirmation.demander({
          titre: "Anonymiser cette fiche ?", libelleConfirmer: "Anonymiser",
          texte: "Le nom, les coordonnées, les documents et les messages seront effacés définitivement : on ne pourra plus contacter cette personne ni la retrouver. Les dossiers et rendez-vous restent dans les statistiques, anonymes. Cette action ne peut pas être annulée.",
          caseAConfirmer: `Je confirme l'anonymisation de la fiche de ${getFullName(beneficiary)}`,
          action: () => feedback.run(async () => (await anonymizeBeneficiary(id)).error, "La fiche a été anonymisée."),
        })}>Anonymiser la fiche</button>
      </div>
      {confirmation.fenetre}
    </>
  );
}
