"use client";

import { useId, useState, type FormEvent } from "react";
import BoutonRetirer from "@/components/ui/BoutonRetirer";
import Message from "@/components/ui/Message";
import { useConfirmation } from "@/components/ui/useConfirmation";
import { erreursListe } from "@/lib/liste-memoire";
import { motifsAnnulation } from "@/lib/motifs-annulation";
import { motifsBlocage } from "@/lib/motifs-blocage";
import { motifsRefus } from "@/lib/motifs-refus";

import { deplacerElement } from "@/lib/texte";
import IconeChevron from "@/components/icones/IconeChevron";
/** Les listes réglables, et ce qui change de l'une à l'autre. */
const listes = {
  refus: {
    store: motifsRefus,
    exemple: "Nouveau motif (ex. : Traduction certifiée manquante)",
    usage: "quand ils refusent une pièce",
    note: "L'agent peut toujours choisir « Autre motif… » et l'écrire lui-même.",
  },
  blocage: {
    store: motifsBlocage,
    exemple: "Nouveau motif (ex. : Visite à domicile)",
    usage: "quand ils bloquent un créneau",
    note: "L'agent peut toujours choisir « Autre » et écrire son motif.",
  },
  annulation: {
    store: motifsAnnulation,
    exemple: "Nouveau motif (ex. : Rendez-vous pris en double)",
    usage: "quand ils annulent un rendez-vous",
    note: "L'agent ou l'administrateur peut toujours choisir « Autre » et écrire son motif.",
  },
};

/** Liste de motifs réglée par l'administrateur : modifier, réordonner, retirer, ajouter. */
export default function EditeurMotifs({ liste }: { liste: keyof typeof listes }) {
  const confirmation = useConfirmation();
  const { store, exemple, usage, note } = listes[liste];
  const ajoutId = useId();
  const enregistres = store.useListe();
  const [motifs, setMotifs] = useState(enregistres);
  const [nouveau, setNouveau] = useState("");
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [retour, setRetour] = useState<string | null>(null);

  function changer(suivants: string[]) {
    setMotifs(suivants);
    setErreurs([]);
    setRetour(null);
  }

  const deplacer = (index: number, sens: -1 | 1) => changer(deplacerElement(motifs, index, sens));

  function ajouter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!nouveau.trim()) return;
    changer([...motifs, nouveau.trim()]);
    setNouveau("");
  }

  function enregistrer() {
    const propres = motifs.map((motif) => motif.trim());
    const trouvees = erreursListe(propres);
    setErreurs(trouvees);
    if (trouvees.length > 0) return;
    store.enregistrer(propres);
    setRetour(`${propres.length} motifs enregistrés. Ils sont proposés aux agents ${usage}.`);
  }

  return (
    <>
      {retour && <Message type="succes">{retour}</Message>}
      <ol className="etapes-modele">
        {motifs.map((motif, index) => (
          // L'index sert de clé : les motifs se modifient sur place.
          <li key={index} className="etape-modele">
            <span className="etape-modele-numero" aria-hidden="true">{index + 1}</span>
            <label htmlFor={`${ajoutId}-${index}`} className="texte-masque">Motif {index + 1}</label>
            <input id={`${ajoutId}-${index}`} value={motif} onChange={(evenement) => changer(motifs.map((motifExistant, positionMotif) => (positionMotif === index ? evenement.target.value : motifExistant)))} />
            <button type="button" className="file-action" disabled={index === 0} aria-label={`Monter le motif ${index + 1}`} onClick={() => deplacer(index, -1)}>
              <IconeChevron sens="haut" className="icon" />
            </button>
            <button type="button" className="file-action" disabled={index === motifs.length - 1} aria-label={`Descendre le motif ${index + 1}`}
              onClick={() => deplacer(index, 1)}>
              <IconeChevron sens="bas" className="icon" />
            </button>
            <BoutonRetirer description={`le motif « ${motif} »`} onClick={() => changer(motifs.toSpliced(index, 1))} />
          </li>
        ))}
      </ol>
      <form className="ajout-ligne" onSubmit={ajouter}>
        <label htmlFor={ajoutId} className="texte-masque">Nouveau motif</label>
        <input id={ajoutId} placeholder={exemple} value={nouveau}
          onChange={(evenement) => setNouveau(evenement.target.value)} />
        <button type="submit" className="btn btn-outline">
          + Ajouter le motif
        </button>
      </form>
      <p className="hint">{note}</p>

      {erreurs.length > 0 && (
        <div role="alert" className="notice-erreur">
          {erreurs.map((erreur) => (
            <p key={erreur} className="form-error">
              {erreur}
            </p>
          ))}
        </div>
      )}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={() => confirmation.demander({ titre: "Rétablir la liste d'origine ?",
          libelleConfirmer: "Rétablir", texte: "Les motifs ajoutés, modifiés ou retirés seront remplacés par la liste d'origine.",
          caseAConfirmer: "Je confirme le retour à la liste d'origine", action: () => changer(store.initiaux) })}>
          Rétablir la liste d&apos;origine
        </button>
        <button type="button" className="btn" onClick={enregistrer}>
          Enregistrer
        </button>
      </div>
      {confirmation.fenetre}
    </>
  );
}
