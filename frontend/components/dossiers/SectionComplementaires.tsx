import BoutonApercu from "@/components/ui/BoutonApercu";
import Section from "@/components/ui/Section";
import { mesDossiers } from "@/lib/mes-dossiers";

/**
 * Documents complémentaires envoyés par le bénéficiaire de lui-même (non demandés) : l'agent les voit ici.
 * Rien ne s'affiche s'il n'en a envoyé aucun. TODO : fournis par l'API avec le dossier.
 */
export default function SectionComplementaires({ reference }: { reference: string }) {
  const documents = mesDossiers().find((dossier) => dossier.reference === reference)?.complementaires ?? [];
  if (documents.length === 0) return null;
  return (
    <Section titre="Documents complémentaires" aide="Envoyés par le bénéficiaire sans avoir été demandés.">
      <ul className="demandes">
        {documents.map((document) => (
          <li key={`${document.nom}-${document.envoyeLe}`} className="demande">
            <span className="file-infos">
              <span className="file-name">{document.nom}</span>
              <span className="file-meta">Envoyé le {document.envoyeLe}</span>
            </span>
            {document.url ? <BoutonApercu nom={document.nom} url={document.url} /> : <span className="pill pill-neutre">Reçu</span>}
          </li>
        ))}
      </ul>
    </Section>
  );
}
