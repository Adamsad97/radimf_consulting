import { consultations, type Consultation } from "@/lib/rendez-vous";

type Props = {
  choix: Consultation | null;
  onChoisir: (consultation: Consultation) => void;
  onContinuer: () => void;
};

/** Étape 1 : choix du type de consultation. */
export default function EtapeConsultation({ choix, onChoisir, onContinuer }: Props) {
  return (
    <>
      <h2>Type de consultation</h2>
      <div className="choices">
        {consultations.map((item) => {
          const choisie = item.id === choix?.id;
          return (
            <button
              key={item.id}
              type="button"
              className={choisie ? "choice choice-selected" : "choice"}
              aria-pressed={choisie}
              onClick={() => onChoisir(item)}
            >
              <span className="choice-title">{item.title}</span>
              <span className="choice-meta">
                {item.durationLabel} · {item.price}
              </span>
              <span className="choice-text">{item.text}</span>
            </button>
          );
        })}
      </div>
      <div className="booking-actions">
        <button type="button" className="btn" disabled={!choix} onClick={onContinuer}>
          Continuer
        </button>
      </div>
    </>
  );
}
