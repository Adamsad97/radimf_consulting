import type { Transmission } from "@/lib/dossiers-agent";

/** Notes laissées par les agents précédents : affichées en tête du dossier repris. */
export default function NotesTransmission({ transmissions }: { transmissions: Transmission[] }) {
  if (transmissions.length === 0) return null;
  return (
    <section className="transmissions" aria-label="Notes de transmission">
      {transmissions.map((transmission) => (
        <div key={transmission.id} className="note transmission">
          <p className="transmission-entete">
            Dossier transmis par <strong>{transmission.expediteur}</strong> à <strong>{transmission.destinataire}</strong>, le {transmission.date}
          </p>
          <p className="transmission-texte">{transmission.note}</p>
        </div>
      ))}
    </section>
  );
}
