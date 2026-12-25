"use client";

import BoutonRetirer from "@/components/ui/BoutonRetirer";
import BoutonTri from "@/components/ui/BoutonTri";
import Pagination from "@/components/ui/Pagination";
import { useListe } from "@/components/ui/useListe";
import Vide from "@/components/ui/Vide";

const PAGE_SIZE = 5;

type AvailabilityItem = {
  id: string;
  /** Début, au format « 2027-01-05 » ou « 2027-01-05T09:30 ». */
  startsAt: string;
  title: string;
  detail: string;
  /** « l'absence du… » : complète « Retirer ». */
  removalLabel: string;
};

type Props = {
  items: AvailabilityItem[];
  emptyText: string;
  paginationLabel: string;
  onRemove: (id: string) => void;
};

/** Absences ou créneaux bloqués à venir, du plus proche au plus lointain. */
export default function AvailabilityList({ items, emptyText, paginationLabel, onRemove }: Props) {
  const list = useListe(items, { parPage: PAGE_SIZE, dateDe: ({ startsAt }) => startsAt, aVenir: true });
  return (
    <>
      <BoutonTri {...list.tri} />
      {list.visibles.length > 0 ? (
        <ul key={list.cle} className="files liste-paginee">
          {list.visibles.map(({ id, title, detail, removalLabel }) => (
            <li key={id} className="file">
              <span className="file-infos">
                <span className="file-name">{title}</span>
                <span className="file-meta">{detail}</span>
              </span>
              <BoutonRetirer description={removalLabel} onClick={() => onRemove(id)} />
            </li>
          ))}
        </ul>
      ) : (
        <Vide>{emptyText}</Vide>
      )}
      <Pagination {...list.pagination} libelle={paginationLabel} />
    </>
  );
}
