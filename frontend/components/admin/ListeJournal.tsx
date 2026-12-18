import Surligne from "@/components/ui/Surligne";
import { depuisDateIso } from "@/lib/dates";
import { libellesTypeAction, type EntreeJournal } from "@/lib/journal";
import { initiales, majuscule } from "@/lib/texte";

type Props = {
  entrees: EntreeJournal[];
  /** Terme recherché (déjà simplifié), surligné dans les actions. */
  terme?: string;
  /** Date du jour (AAAA-MM-JJ), pour « Aujourd'hui » et « Hier ». */
  aujourdhui: string;
  hier: string;
};

const libellesRole: Record<EntreeJournal["role"], string> = {
  admin: "Administrateur",
  agent: "Agent",
  beneficiaire: "Bénéficiaire",
  systeme: "Automatique",
};

const formatJour = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

function titreJour(jour: string, aujourdhui: string, hier: string): string {
  if (jour === aujourdhui) return "Aujourd'hui";
  if (jour === hier) return "Hier";
  return majuscule(formatJour.format(depuisDateIso(jour)));
}

/** Entrées du journal groupées par jour, en frise : qui (pastille selon le rôle), quand, quoi, et le type d'action. */
export default function ListeJournal({ entrees, terme = "", aujourdhui, hier }: Props) {
  const jours = [...new Set(entrees.map((entree) => entree.quand.slice(0, 10)))];

  return (
    <>
      {jours.map((jour) => (
        <section key={jour} className="journal-jour" aria-labelledby={`jour-${jour}`}>
          <h3 id={`jour-${jour}`} className="journal-jour-titre">
            {titreJour(jour, aujourdhui, hier)}
          </h3>
          <ul className="journal-liste">
            {entrees
              .filter((entree) => entree.quand.startsWith(jour))
              .map((entree) => (
                <li key={entree.id} className="journal-entree">
                  <span className={`journal-pastille activite-role-${entree.role}`} aria-hidden="true">{initiales(entree.auteur)}</span>
                  <span className="journal-contenu">
                    <span className="journal-tete">
                      <time className="journal-heure" dateTime={entree.quand}>
                        {Number(entree.quand.slice(11, 13))} h {entree.quand.slice(14, 16)}
                      </time>
                      <span className={`journal-type journal-type-${entree.type}`}>{libellesTypeAction[entree.type]}</span>
                    </span>
                    <span className="journal-action"><Surligne texte={entree.action} terme={terme} /></span>
                    <span className="file-meta">
                      <Surligne texte={`${entree.auteur} · ${libellesRole[entree.role]}${entree.objet ? ` · ${entree.objet}` : ""}`} terme={terme} />
                    </span>
                  </span>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </>
  );
}
