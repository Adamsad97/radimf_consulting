import { libelleDuree, libellePrix, type Prestation } from "@/lib/prestations";

type Props = {
  prestation: Prestation;
  onModifier: () => void;
  onRetirer: () => void;
};

/** Une prestation : intitulé, durée, prix, description, réservation en ligne. */
export default function CartePrestation({ prestation, onModifier, onRetirer }: Props) {
  return (
    <li className="demande">
      <span className="file-infos">
        <span className="file-name">{prestation.titre}</span>
        <span className="file-meta">
          {libelleDuree(prestation.duree)} · {libellePrix(prestation.prix)}
          {prestation.description && ` · ${prestation.description}`}
        </span>
      </span>
      <span className={prestation.reservable ? "pill" : "pill pill-neutre"}>
        {prestation.reservable ? "Réservable en ligne" : "Non réservable en ligne"}
      </span>
      <span className="piece-actions">
        <button type="button" className="file-action" onClick={onModifier}>
          Modifier
        </button>
        <button type="button" className="file-action file-action-danger" onClick={onRetirer}>
          Retirer
        </button>
      </span>
    </li>
  );
}
