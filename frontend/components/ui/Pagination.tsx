import IconeChevron from "@/components/icones/IconeChevron";
import { majuscule } from "@/lib/texte";

type Props = {
  /** Page affichée, à partir de 1. */
  page: number;
  parPage: number;
  total: number;
  /** Nom des éléments au pluriel (ex. : « comptes »). */
  libelle: string;
  onPage: (page: number) => void;
  /** Version resserrée pour un bloc étroit : flèches et « 1–5 sur 17 », sans numéros de page. */
  compacte?: boolean;
};

/** Numéros affichés : la première et la dernière page, la page courante et ses voisines ; « … » entre les écarts. */
function numeros(page: number, pages: number): (number | "…")[] {
  const retenus = [...new Set([1, page - 1, page, page + 1, pages])].filter((numero) => numero >= 1 && numero <= pages).sort((premierNumero, secondNumero) => premierNumero - secondNumero);
  return retenus.flatMap((numero, index) => (index > 0 && numero - retenus[index - 1] > 1 ? ["…" as const, numero] : [numero]));
}

/** Navigation entre les pages d'une liste : Précédent, numéros de page, Suivant, et position dans la liste. */
export default function Pagination({ page, parPage, total, libelle, onPage, compacte }: Props) {
  const pages = Math.max(1, Math.ceil(total / parPage));
  if (total <= parPage) return null;
  const premier = (page - 1) * parPage + 1;
  const dernier = Math.min(page * parPage, total);

  return (
    <nav className={compacte ? "pagination pagination-compacte" : "pagination"} aria-label={`Pages des ${libelle}`}>
      <button type="button" className="pagination-fleche" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Page précédente">
        <IconeChevron sens="gauche" />
        <span className="pagination-fleche-libelle">Précédent</span>
      </button>

      {!compacte && (
        <ol className="pagination-pages">
          {numeros(page, pages).map((numero, index) => (
            <li key={`${numero}-${index}`}>
              {numero === "…" ? (
                <span className="pagination-ellipse" aria-hidden="true">…</span>
              ) : (
                <button type="button" className="pagination-page" aria-current={numero === page ? "page" : undefined}
                  aria-label={`Page ${numero}`} onClick={() => onPage(numero)}>
                  {numero}
                </button>
              )}
            </li>
          ))}
        </ol>
      )}

      <button type="button" className="pagination-fleche" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Page suivante">
        <span className="pagination-fleche-libelle">Suivant</span>
        <IconeChevron sens="droite" />
      </button>

      <p className="pagination-position" aria-live="polite">
        {compacte ? `${premier}–${dernier} sur ${total}` : `${majuscule(libelle)} ${premier} à ${dernier} sur ${total}`}
      </p>
    </nav>
  );
}
