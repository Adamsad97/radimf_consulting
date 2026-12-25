import type { ServiceOffering } from "@/lib/appointments";
import { libelleDuree, libellePrix } from "@/lib/prestations";

type Props = {
  serviceOfferings: ServiceOffering[];
  chosenOffering: ServiceOffering | null;
  onChoose: (serviceOffering: ServiceOffering) => void;
  onContinue: () => void;
};

/** Étape d'une prise de rendez-vous : choix du type de consultation. */
export default function ServiceOfferingStep({ serviceOfferings, chosenOffering, onChoose, onContinue }: Props) {
  return (
    <>
      <h2>Type de consultation</h2>
      <div className="choices">
        {serviceOfferings.map((serviceOffering) => {
          const { id, title, durationInMinutes, priceInCents, description } = serviceOffering;
          const isChosen = id === chosenOffering?.id;
          return (
            <button key={id} type="button" className={isChosen ? "choice choice-selected" : "choice"} aria-pressed={isChosen} onClick={() => onChoose(serviceOffering)}>
              <span className="choice-title">{title}</span>
              <span className="choice-meta">{libelleDuree(durationInMinutes)} · {libellePrix(priceInCents && priceInCents / 100)}</span>
              <span className="choice-text">{description}</span>
            </button>
          );
        })}
      </div>
      <div className="booking-actions">
        <button type="button" className="btn" disabled={!chosenOffering} onClick={onContinue}>
          Continuer
        </button>
      </div>
    </>
  );
}
