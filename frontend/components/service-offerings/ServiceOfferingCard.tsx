import { formatDuration, formatPrice, type ServiceOffering } from "@/lib/service-offerings";

type Props = { serviceOffering: ServiceOffering; onEdit: () => void; onRemove: () => void };

/** Une prestation : intitulé, durée, prix, description, réservation en ligne. */
export default function ServiceOfferingCard({ serviceOffering, onEdit, onRemove }: Props) {
  const { title, durationInMinutes, priceInCents, description, isBookableOnline } = serviceOffering;
  return (
    <li className="demande">
      <span className="file-infos">
        <span className="file-name">{title}</span>
        <span className="file-meta">{formatDuration(durationInMinutes)} · {formatPrice(priceInCents)}{description && ` · ${description}`}</span>
      </span>
      <span className={isBookableOnline ? "pill" : "pill pill-neutre"}>{isBookableOnline ? "Réservable en ligne" : "Non réservable en ligne"}</span>
      <span className="piece-actions">
        <button type="button" className="file-action" onClick={onEdit}>Modifier</button>
        <button type="button" className="file-action file-action-danger" onClick={onRemove}>Retirer</button>
      </span>
    </li>
  );
}
