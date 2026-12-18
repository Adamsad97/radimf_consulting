"use client";

import { useState } from "react";
import FenetreTemoignage from "@/components/admin/FenetreTemoignage";
import PhotoTemoin from "@/components/temoignages/PhotoTemoin";
import BoutonRetirer from "@/components/ui/BoutonRetirer";
import BoutonTri from "@/components/ui/BoutonTri";
import Interrupteur from "@/components/ui/Interrupteur";
import Message from "@/components/ui/Message";
import Pagination from "@/components/ui/Pagination";
import { useConfirmation } from "@/components/ui/useConfirmation";
import { useListe } from "@/components/ui/useListe";
import Vide from "@/components/ui/Vide";
import { depuisDateIso, formatDateLongue, versDateIso } from "@/lib/dates";
import { inscrireJournal } from "@/lib/journal";
import {
  ajouterTemoignage, estCorrige, libellesSource, modifierTemoignage, signatureAffichee, supprimerTemoignage, type Temoignage,
} from "@/lib/temoignages";
import { useTemoignages } from "@/lib/temoignages-memoire";

type Onglet = "tous" | "visibles" | "masques";
const libellesOnglet: Record<Onglet, string> = { tous: "Tous", visibles: "Visibles sur le site", masques: "Non visibles" };
const garder: Record<Onglet, (temoignage: Temoignage) => boolean> = {
  tous: () => true, visibles: (temoignage) => temoignage.visible, masques: (temoignage) => !temoignage.visible,
};

/** Témoignages (administration) : rendre visible ou non sur le site, corriger l'orthographe, photo facultative, ajouter, retirer. */
export default function Temoignages() {
  const temoignages = useTemoignages();
  const [onglet, setOnglet] = useState<Onglet>("tous");
  const [edition, setEdition] = useState<Temoignage | "nouveau" | null>(null);
  const [retour, setRetour] = useState<string | null>(null);
  const confirmation = useConfirmation();
  const liste = useListe(temoignages.filter(garder[onglet]), { parPage: 5, dateDe: (temoignage) => temoignage.quand });
  const journal = (action: string, temoignage: Pick<Temoignage, "texte">) =>
    inscrireJournal({ auteur: "Vous", role: "admin", type: "parametrage", action, objet: temoignage.texte.slice(0, 60) });

  function changerVisibilite(temoignage: Temoignage, visible: boolean) {
    confirmation.demander({
      titre: visible ? "Rendre ce témoignage visible sur le site ?" : "Masquer ce témoignage du site ?",
      texte: visible ? "Tous les visiteurs du site pourront le lire, signé « " + signatureAffichee(temoignage) + " »." : "Il ne s'affichera plus sur le site ; vous pourrez le rendre visible à nouveau.",
      libelleConfirmer: visible ? "Rendre visible" : "Masquer",
      caseAConfirmer: visible ? "Je confirme la publication de ce témoignage" : "Je confirme le masquage de ce témoignage",
      danger: !visible,
      action: () => {
        modifierTemoignage(temoignage.id, { visible });
        journal(visible ? "Témoignage rendu visible sur le site" : "Témoignage masqué du site", temoignage);
        setRetour(visible ? "Le témoignage est visible sur le site." : "Le témoignage n'est plus visible sur le site.");
      },
    });
  }

  return (
    <>
      {retour && <Message type="succes">{retour}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn" onClick={() => { setEdition("nouveau"); setRetour(null); }}>+ Ajouter un témoignage reçu à l&apos;agence</button>
      </div>

      <div className="onglets section-titre" role="tablist" aria-label="Témoignages">
        {(Object.keys(libellesOnglet) as Onglet[]).map((choix) => (
          <button key={choix} type="button" role="tab" aria-selected={onglet === choix}
            className={onglet === choix ? "onglet onglet-actif bouton-lien" : "onglet bouton-lien"} onClick={() => { setOnglet(choix); liste.allerA(1); }}>
            {libellesOnglet[choix]} ({temoignages.filter(garder[choix]).length})
          </button>
        ))}
      </div>
      <BoutonTri {...liste.tri} />

      {liste.visibles.length > 0 ? (
        <ul key={liste.cle} className="demandes liste-paginee">
          {liste.visibles.map((temoignage) => (
            <li key={temoignage.id} className="demande temoignage-ligne">
              <PhotoTemoin temoignage={temoignage} />
              <span className="file-infos">
                <span className="avis-commentaire">« {temoignage.texte} »</span>
                <span className="file-meta">
                  {signatureAffichee(temoignage)}{temoignage.contexte && ` · ${temoignage.contexte}`} · le {formatDateLongue.format(depuisDateIso(temoignage.quand))}
                </span>
                <span className="file-meta">{libellesSource[temoignage.source]}{estCorrige(temoignage) && " · orthographe corrigée"}</span>
              </span>
              <Interrupteur libelle="Visible sur le site" actif={temoignage.visible} etats={{ actif: "Visible", inactif: "Masqué" }}
                onChange={(visible) => changerVisibilite(temoignage, visible)} />
              <span className="piece-actions">
                <button type="button" className="file-action" onClick={() => { setEdition(temoignage); setRetour(null); }}>Corriger</button>
                <BoutonRetirer description="ce témoignage" consequence="Il sera supprimé définitivement et ne pourra plus être publié."
                  onClick={() => { supprimerTemoignage(temoignage.id); journal("Témoignage supprimé", temoignage); setRetour("Le témoignage a été supprimé."); }} />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Vide>Aucun témoignage.</Vide>
      )}
      <Pagination {...liste.pagination} libelle="témoignages" />

      <FenetreTemoignage temoignage={edition} onFermer={() => setEdition(null)}
        onEnregistrer={(valeurs) => {
          if (edition === "nouveau") {
            ajouterTemoignage({ ...valeurs, source: "agence", quand: versDateIso(new Date()) });
            journal("Témoignage reçu à l'agence ajouté", valeurs);
            setRetour("Le témoignage est ajouté, non visible : rendez-le visible quand il est prêt.");
            setOnglet("tous");
            liste.allerA(1);
          } else if (edition) {
            modifierTemoignage(edition.id, valeurs);
            journal("Témoignage corrigé", valeurs);
            setRetour("Le témoignage a été corrigé.");
          }
          setEdition(null);
        }} />
      {confirmation.fenetre}
    </>
  );
}
