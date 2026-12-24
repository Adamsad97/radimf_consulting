"use client";

import Section from "@/components/ui/Section";
import { aujourdhuiFormate, piecesBloquantes, type DossierAgent } from "@/lib/dossiers-agent";
import Pictogramme from "@/components/icones/Pictogramme";

type Etapes = DossierAgent["etapes"];
const libelles = { faite: "Terminée", "en-cours": "En cours", "a-venir": "À venir" } as const;

/**
 * Étapes de l'accompagnement, prédéfinies selon le type de dossier.
 * L'agent valide l'étape en cours : le dossier passe automatiquement à la suivante.
 * Il ne peut pas créer d'étape lui-même, et ne peut valider une étape
 * que lorsque toutes les pièces qui y sont rattachées sont vérifiées.
 */
export default function SectionEtapes({
  etapes,
  pieces,
  modifiable,
  onChange,
}: {
  etapes: Etapes;
  pieces: DossierAgent["pieces"];
  modifiable: boolean;
  onChange: (etapes: Etapes, message: string) => void;
}) {
  function terminer(id: string) {
    const index = etapes.findIndex((etape) => etape.id === id);
    const suite = etapes.map((etape, position) => {
      if (position === index) return { ...etape, etat: "faite" as const, date: aujourdhuiFormate() };
      if (position === index + 1 && etape.etat === "a-venir") return { ...etape, etat: "en-cours" as const };
      return etape;
    });
    const prochaine = suite[index + 1];
    onChange(
      suite,
      `Étape « ${etapes[index].titre} » validée.${prochaine ? ` Le dossier passe à l'étape : ${prochaine.titre}.` : " Toutes les étapes sont terminées."}`,
    );
  }

  return (
    <Section titre="Étapes de l'accompagnement" aide="Visibles par le bénéficiaire. Une étape se valide quand toutes ses pièces sont vérifiées.">
      <ol className="frise">
        {etapes.map((etape) => (
          <li key={etape.id} className={`frise-etape frise-${etape.etat}`}>
            <span className="frise-titre">{etape.titre}</span>
            <span className="frise-meta">
              {libelles[etape.etat]}
              {etape.date && ` · ${etape.date}`}
            </span>
            {modifiable && etape.etat === "en-cours" && (
              <BoutonOuBlocage nombre={piecesBloquantes({ pieces }, etape.id).length} onValider={() => terminer(etape.id)} />
            )}
          </li>
        ))}
      </ol>
    </Section>
  );
}

/** Bouton de validation, ou message tant que des pièces de l'étape manquent. */
function BoutonOuBlocage({ nombre, onValider }: { nombre: number; onValider: () => void }) {
  if (nombre > 0) {
    return (
      <span className="frise-blocage" role="status">
        {nombre === 1
          ? "1 pièce reste à recevoir ou à vérifier avant de valider cette étape."
          : `${nombre} pièces restent à recevoir ou à vérifier avant de valider cette étape.`}
      </span>
    );
  }
  return (
    <button type="button" className="file-action frise-action" onClick={onValider}>
      <Pictogramme nom="coche" className="icon" />
      Valider cette étape
    </button>
  );
}
