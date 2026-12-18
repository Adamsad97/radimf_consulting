import { useId } from "react";
import Champ from "@/components/ui/Champ";

export const AUTRE = "autre";

type Props = {
  /** Motifs proposés : [valeur, libellé]. « Autre (à préciser) » est ajouté à la fin. */
  options: [string, string][];
  motif: string;
  precision: string;
  exemple: string;
  onChange: (changements: { motif?: string; precision?: string }) => void;
};

/** Motif obligatoire : choisi dans la liste, ou saisi après « Autre (à préciser) ». */
export default function ChoixMotif({ options, motif, precision, exemple, onChange }: Props) {
  const ids = { motif: useId(), precision: useId() };
  return (
    <>
      <Champ id={ids.motif} label="Motif" requis>
        <select id={ids.motif} value={motif} onChange={(evenement) => onChange({ motif: evenement.target.value })}>
          <option value="" disabled>Choisir un motif</option>
          {options.map(([valeur, libelle]) => <option key={valeur} value={valeur}>{libelle}</option>)}
          <option value={AUTRE}>Autre (à préciser)</option>
        </select>
      </Champ>
      {motif === AUTRE && (
        <Champ id={ids.precision} label="Précisez le motif" requis>
          <input id={ids.precision} maxLength={80} placeholder={exemple} value={precision}
            onChange={(evenement) => onChange({ precision: evenement.target.value })} autoFocus />
        </Champ>
      )}
    </>
  );
}

/** Motif retenu (le texte saisi pour « Autre »), ou "" s'il manque. */
export const motifRetenu = (motif: string, precision: string) => (motif === AUTRE ? precision.trim() : motif);

/** Liste de libellés → options de ChoixMotif. */
export const enOptions = (libelles: string[]): [string, string][] => libelles.map((libelle) => [libelle, libelle]);
