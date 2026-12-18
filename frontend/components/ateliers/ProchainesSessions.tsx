"use client";

import { useState } from "react";
import FenetreInscription from "@/components/ateliers/FenetreInscription";
import CarteSession from "@/components/ateliers/CarteSession";
import BoutonTri from "@/components/ui/BoutonTri";
import Pagination from "@/components/ui/Pagination";
import { useListe } from "@/components/ui/useListe";
import Message from "@/components/ui/Message";
import Vide from "@/components/ui/Vide";
import { placesRestantes, type SessionAtelier } from "@/lib/ateliers";
import { useSessions } from "@/lib/ateliers-memoire";
import { useAujourdhui } from "@/lib/aujourdhui";

/** Prochaines sessions sur la page publique ; inscription sans compte (coordonnées demandées). */
export default function ProchainesSessions() {
  const aujourdhui = useAujourdhui();
  const liste = useListe(useSessions().filter((session) => !session.annulee && aujourdhui !== null && session.date >= aujourdhui),
    { parPage: 5, dateDe: (session) => session.date, aVenir: true });
  const [aInscrire, setAInscrire] = useState<SessionAtelier | null>(null);
  const [retour, setRetour] = useState<string | null>(null);
  if (!aujourdhui) return null;
  return (
    <>
      {retour && <Message type="succes">{retour}</Message>}
      <BoutonTri {...liste.tri} />
      {liste.visibles.length > 0 ? (
        <ul key={liste.cle} className="ateliers liste-paginee">
          {liste.visibles.map((session) => (
            <CarteSession key={session.id} session={session}>
              <button type="button" className="btn" onClick={() => setAInscrire(session)}>
                {placesRestantes(session) > 0 ? "S'inscrire" : "Liste d'attente"}
              </button>
            </CarteSession>
          ))}
        </ul>
      ) : (
        <Vide>Aucune session programmée pour le moment.</Vide>
      )}
      <Pagination {...liste.pagination} libelle="sessions" />
      <FenetreInscription session={aInscrire} onFermer={() => setAInscrire(null)} onInscrit={(message) => { setRetour(message); setAInscrire(null); }} />
    </>
  );
}
