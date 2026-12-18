"use client";

import { useState } from "react";
import FenetreAnnonce from "@/components/admin/FenetreAnnonce";
import BoutonTri from "@/components/ui/BoutonTri";
import FenetreConfirmation from "@/components/ui/FenetreConfirmation";
import Message from "@/components/ui/Message";
import Pagination from "@/components/ui/Pagination";
import { useListe } from "@/components/ui/useListe";
import Vide from "@/components/ui/Vide";
import {
  enregistrerAnnonce, etatAnnonce, libellesEtatAnnonce, libellesNiveau, libellesPublic, nouvelIdAnnonce, supprimerAnnonce,
  type Annonce, type EtatAnnonce,
} from "@/lib/annonces";
import { useAnnonces } from "@/lib/annonces-memoire";
import { depuisDateIso, formatDateLongue } from "@/lib/dates";
import { inscrireJournal } from "@/lib/journal";

const classesEtat: Record<EtatAnnonce, string> = { "en-cours": "pill", programmee: "pill pill-a-faire", terminee: "pill pill-neutre" };
const date = (dateIso: string) => formatDateLongue.format(depuisDateIso(dateIso));

/** Annonces : en cours, programmées et terminées ; créer, modifier, supprimer. 5 par page, par date de début. */
export default function Annonces({ aujourdhui }: { aujourdhui: string }) {
  const liste = useListe(useAnnonces(), { parPage: 5, dateDe: (annonce) => annonce.du });
  const [edition, setEdition] = useState<Annonce | "nouvelle" | null>(null);
  const [aSupprimer, setASupprimer] = useState<Annonce | null>(null);
  const [retour, setRetour] = useState<string | null>(null);

  function enregistrer(valeurs: Omit<Annonce, "id">) {
    const nouvelle = edition === "nouvelle";
    enregistrerAnnonce({ id: edition && edition !== "nouvelle" ? edition.id : nouvelIdAnnonce(), ...valeurs });
    inscrireJournal({ auteur: "Vous", role: "admin", type: "parametrage", action: nouvelle ? "Annonce publiée" : "Annonce modifiée", objet: valeurs.texte });
    setRetour(nouvelle ? "L'annonce est publiée : elle s'affichera aux dates choisies." : "L'annonce a été modifiée.");
    setEdition(null);
    if (nouvelle) liste.allerA(1);
  }

  return (
    <>
      {retour && <Message type="succes">{retour}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn" onClick={() => setEdition("nouvelle")}>+ Nouvelle annonce</button>
      </div>
      <BoutonTri {...liste.tri} />

      {liste.visibles.length > 0 ? (
        <ul key={liste.cle} className="demandes liste-paginee">
          {liste.visibles.map((annonce) => {
            const etat = etatAnnonce(annonce, aujourdhui);
            return (
              <li key={annonce.id} className={`demande annonce-ligne annonce-ligne-${annonce.niveau}`}>
                <span className="file-infos">
                  <span className="file-name">{annonce.texte}</span>
                  <span className="file-meta">
                    {libellesPublic[annonce.public]} · {libellesNiveau[annonce.niveau]} · du {date(annonce.du)} au {date(annonce.au)}
                  </span>
                </span>
                <span className={classesEtat[etat]}>{libellesEtatAnnonce[etat]}</span>
                <span className="piece-actions">
                  <button type="button" className="file-action" onClick={() => setEdition(annonce)}>Modifier</button>
                  <button type="button" className="file-action file-action-danger" onClick={() => setASupprimer(annonce)}>Supprimer</button>
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <Vide>Aucune annonce.</Vide>
      )}
      <Pagination {...liste.pagination} libelle="annonces" />

      <FenetreAnnonce annonce={edition} aujourdhui={aujourdhui} onFermer={() => setEdition(null)} onEnregistrer={enregistrer} />
      <FenetreConfirmation ouvert={aSupprimer !== null} titre="Supprimer cette annonce ?" libelleConfirmer="Supprimer" danger
        caseAConfirmer="Je confirme la suppression de cette annonce"
        onFermer={() => setASupprimer(null)}
        onConfirmer={() => {
          if (aSupprimer) {
            supprimerAnnonce(aSupprimer.id);
            inscrireJournal({ auteur: "Vous", role: "admin", type: "parametrage", action: "Annonce supprimée", objet: aSupprimer.texte });
            setRetour("L'annonce a été supprimée.");
          }
          setASupprimer(null);
        }}>
        <p>Elle ne s&apos;affichera plus sur le site.</p>
      </FenetreConfirmation>
    </>
  );
}
