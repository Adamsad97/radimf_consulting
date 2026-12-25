"use client";

import { useState } from "react";
import { addServiceOffering, removeServiceOffering, updateServiceOffering } from "@/app/actions/settings";
import ServiceOfferingCard from "@/components/service-offerings/ServiceOfferingCard";
import ServiceOfferingDialog from "@/components/service-offerings/ServiceOfferingDialog";
import { useActionFeedback } from "@/components/ui/useActionFeedback";
import { useConfirmation } from "@/components/ui/useConfirmation";
import Vide from "@/components/ui/Vide";
import type { ServiceOffering, ServiceOfferingDetails } from "@/lib/service-offerings";

/** Prestations et tarifs : ajout, modification, retrait. */
export default function ServiceOfferingManagement({ serviceOfferings }: { serviceOfferings: ServiceOffering[] }) {
  const [editedOffering, setEditedOffering] = useState<ServiceOffering | "new" | null>(null);
  const feedback = useActionFeedback();
  const confirmation = useConfirmation();

  async function save(details: ServiceOfferingDetails): Promise<string | null> {
    if (!editedOffering) return null;
    const isNew = editedOffering === "new";
    const error = await (isNew ? addServiceOffering(details) : updateServiceOffering(editedOffering.id, details));
    if (error) return error;
    feedback.showSuccess(`« ${details.title} » a été ${isNew ? "ajoutée" : "mise à jour"}.`);
    setEditedOffering(null);
    return null;
  }

  const askToRemove = ({ id, title, isBookableOnline }: ServiceOffering) => confirmation.demander({
    titre: "Retirer cette prestation ?",
    texte: `« ${title} » ne sera plus affichée sur le site${isBookableOnline ? " ni proposée à la réservation" : ""}. Les rendez-vous déjà pris sont conservés.`,
    libelleConfirmer: "Retirer la prestation",
    caseAConfirmer: `Je confirme le retrait de la prestation « ${title} »`,
    danger: true,
    action: () => void feedback.run(() => removeServiceOffering(id), `« ${title} » a été retirée.`),
  });

  return (
    <>
      {feedback.message}
      <div className="booking-actions">
        <button type="button" className="btn" onClick={() => setEditedOffering("new")}>+ Ajouter une prestation</button>
      </div>

      {serviceOfferings.length > 0 ? (
        <ul className="demandes">
          {serviceOfferings.map((serviceOffering) => (
            <ServiceOfferingCard key={serviceOffering.id} serviceOffering={serviceOffering}
              onEdit={() => setEditedOffering(serviceOffering)} onRemove={() => askToRemove(serviceOffering)} />
          ))}
        </ul>
      ) : <Vide>Aucune prestation.</Vide>}

      <ServiceOfferingDialog serviceOffering={editedOffering} onClose={() => setEditedOffering(null)} onSave={save} />
      {confirmation.fenetre}
    </>
  );
}
