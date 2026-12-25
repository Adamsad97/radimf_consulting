"use client";

import { useId, useState, type FormEvent } from "react";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Interrupteur from "@/components/ui/Interrupteur";
import Message from "@/components/ui/Message";
import { formatDuration, formatPrice, parsePrice, possibleDurations, type ServiceOffering, type ServiceOfferingDetails } from "@/lib/service-offerings";

type Props = {
  /** Nul : fermée ; « new » : ajout ; sinon : prestation à modifier. */
  serviceOffering: ServiceOffering | "new" | null;
  onClose: () => void;
  /** Renvoie l'erreur à afficher, ou null. */
  onSave: (details: ServiceOfferingDetails) => Promise<string | null>;
};

/** Ajout ou modification d'une prestation : intitulé, durée, prix, description, réservation en ligne. */
export default function ServiceOfferingDialog({ serviceOffering, onClose, onSave }: Props) {
  const titleId = useId();
  return (
    <Fenetre ouvert={serviceOffering !== null} onFermer={onClose} titreId={titleId} className="modal modal-large">
      {serviceOffering && <ServiceOfferingForm serviceOffering={serviceOffering === "new" ? null : serviceOffering} titleId={titleId} onClose={onClose} onSave={onSave} />}
    </Fenetre>
  );
}

function ServiceOfferingForm({ serviceOffering, titleId, onClose, onSave }: Omit<Props, "serviceOffering"> & { serviceOffering: ServiceOffering | null; titleId: string }) {
  const fieldIds = { title: useId(), duration: useId(), price: useId(), description: useId() };
  const [values, setValues] = useState({
    title: serviceOffering?.title ?? "",
    durationInMinutes: serviceOffering?.durationInMinutes ?? 60,
    isFree: serviceOffering?.priceInCents === null,
    price: serviceOffering?.priceInCents ? formatPrice(serviceOffering.priceInCents).replace(/[^\d,]/g, "") : "",
    description: serviceOffering?.description ?? "",
    isBookableOnline: serviceOffering?.isBookableOnline ?? true,
  });
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const change = (changes: Partial<typeof values>) => { setValues({ ...values, ...changes }); setError(null); };

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { durationInMinutes, isFree, isBookableOnline } = values;
    const title = values.title.trim();
    const priceInCents = isFree ? null : parsePrice(values.price);
    if (!title) return setError("Indiquez l'intitulé de la prestation.");
    if (!isFree && priceInCents === null) return setError("Indiquez un prix entre 0,01 € et 10 000 €, ou choisissez « Gratuit ».");
    setIsSaving(true);
    setError(await onSave({ title, durationInMinutes, priceInCents, description: values.description.trim(), isBookableOnline }));
    setIsSaving(false);
  }

  return (
    <form onSubmit={save} noValidate>
      <h2 id={titleId}>{serviceOffering ? "Modifier la prestation" : "Ajouter une prestation"}</h2>
      <Champ id={fieldIds.title} label="Intitulé" requis>
        <input id={fieldIds.title} maxLength={200} value={values.title} placeholder="Ex. : Accompagnement administratif" onChange={(event) => change({ title: event.target.value })} />
      </Champ>
      <Champ id={fieldIds.duration} label="Durée" requis>
        <select id={fieldIds.duration} value={values.durationInMinutes} onChange={(event) => change({ durationInMinutes: Number(event.target.value) })}>
          {possibleDurations.map((duration) => <option key={duration} value={duration}>{formatDuration(duration)}</option>)}
        </select>
      </Champ>
      <Champ id={fieldIds.price} label="Prix (en euros)" requis={!values.isFree}>
        <input id={fieldIds.price} inputMode="decimal" value={values.isFree ? "" : values.price} disabled={values.isFree} placeholder="Ex. : 40"
          onChange={(event) => change({ price: event.target.value })} />
      </Champ>
      <Interrupteur libelle="Gratuit" actif={values.isFree} etats={{ actif: "Oui", inactif: "Non" }} onChange={(isFree) => change({ isFree })} />
      <Champ id={fieldIds.description} label="Description (affichée sur le site)">
        <textarea id={fieldIds.description} rows={3} maxLength={1000} value={values.description}
          placeholder="Ex. : Compréhension des courriers, aide à l'organisation des pièces…" onChange={(event) => change({ description: event.target.value })} />
      </Champ>
      <Interrupteur libelle="Réservable en ligne par le public" actif={values.isBookableOnline} etats={{ actif: "Oui", inactif: "Non" }}
        onChange={(isBookableOnline) => change({ isBookableOnline })}
        detail="Désactivez pour une prestation sur devis ou en groupe (ex. : atelier) : elle sera seulement présentée sur la page Tarifs." />
      {error && <Message type="erreur">{error}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onClose}>Annuler</button>
        <button type="submit" className="btn" disabled={isSaving}>{serviceOffering ? "Enregistrer" : "Ajouter la prestation"}</button>
      </div>
    </form>
  );
}
