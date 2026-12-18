"use client";

import { useId, useState } from "react";
import CarteCompte from "@/components/admin/CarteCompte";
import FenetreBlocage from "@/components/admin/FenetreBlocage";
import FenetreCompte from "@/components/admin/FenetreCompte";
import FenetreConfirmation from "@/components/ui/FenetreConfirmation";
import { useConfirmation } from "@/components/ui/useConfirmation";
import Message from "@/components/ui/Message";
import Vide from "@/components/ui/Vide";
import { emailMasque, enregistrerCompte, etatCompte, libellesEtat, nomCompte, genererIdentifiant, nouvelIdCompte, libellesRole, type Compte, type EtatCompte } from "@/lib/comptes";
import { formatDateLongue, trierParDate } from "@/lib/dates";
import { normaliser } from "@/lib/texte";
import { useComptes } from "@/lib/comptes-memoire";
import { inscrireJournal } from "@/lib/journal";
import { nomAgentAffecte } from "@/lib/affectations";

import BoutonTri from "@/components/ui/BoutonTri";
import Pagination from "@/components/ui/Pagination";
import { useListe } from "@/components/ui/useListe";
/**
 * Comptes (agents et administrateurs) : liste, création, modification, blocage / réactivation.
 * Un agent se bloque par suspension (suppléant) ou départ définitif (FenetreBlocage) ; un administrateur se désactive.
 * Aucune modification réelle tant que le back-end n'est pas branché.
 */
const PAR_PAGE = 5;

export default function ComptesAgents() {
  const comptes = useComptes();
  const [onglet, setOnglet] = useState<EtatCompte>("actif");
  const [edition, setEdition] = useState<Compte | "nouveau" | null>(null);
  const [aDesactiver, setADesactiver] = useState<Compte | null>(null);
  const [aBloquer, setABloquer] = useState<Compte | null>(null);
  const [retour, setRetour] = useState<string | null>(null);
  const confirmation = useConfirmation();
  const [recherche, setRecherche] = useState("");
  const rechercheId = useId();
  const terme = normaliser(recherche);
  // Recherche sur le nom, le rôle, l'identifiant et l'e-mail (ce dernier reste masqué à l'affichage).
  const liste = useListe(
    comptes.filter((compte) => etatCompte(compte) === onglet &&
      normaliser(`${nomCompte(compte)} ${libellesRole[compte.role]} ${compte.identifiant} ${compte.email}`).includes(terme)),
    { parPage: PAR_PAGE, dateDe: (compte) => compte.creeLe },
  );

  function changer(compte: Compte, changements: Partial<Compte>, message: string) {
    enregistrerCompte({ ...compte, ...changements });
    setRetour(message);
  }

  function renvoyerIdentifiant(compte: Compte) {
    // TODO : l'API envoie l'identifiant à l'adresse de contact (sans le montrer à l'administrateur).
    inscrireJournal({ auteur: "Vous", role: "admin", type: "compte", action: "Identifiant de connexion renvoyé par e-mail", objet: nomCompte(compte) });
    setRetour(`L'identifiant de connexion de ${nomCompte(compte)} a été renvoyé à son adresse de contact (${emailMasque(compte.email)}).`);
  }

  function confirmerReactivation(compte: Compte) {
    const suppleant = compte.suspension && nomAgentAffecte(compte.suspension.suppleantId);
    confirmation.demander({ titre: "Réactiver ce compte ?", libelleConfirmer: "Réactiver le compte", danger: false,
      texte: `${nomCompte(compte)} pourra de nouveau se connecter.${suppleant ? ` Ses dossiers lui reviennent : ${suppleant} n'y aura plus accès.` : ""}`,
      caseAConfirmer: `Je confirme la réactivation du compte de ${nomCompte(compte)}`, action: () => reactiver(compte) });
  }

  function reactiver(compte: Compte) {
    const suppleant = compte.suspension && nomAgentAffecte(compte.suspension.suppleantId);
    changer(compte, { actif: true, suspension: undefined },
      `Le compte de ${nomCompte(compte)} est réactivé.${suppleant ? ` Il retrouve ses dossiers ; ${suppleant} n'y a plus accès.` : ""}`);
    inscrireJournal({ auteur: "Vous", role: "admin", type: "compte", action: "Compte réactivé", objet: nomCompte(compte) });
  }

  return (
    <>
      {retour && <Message type="succes">{retour}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn" onClick={() => setEdition("nouveau")}>
          + Créer un compte
        </button>
      </div>

      <div className="onglets" role="tablist" aria-label="État des comptes">
        {(["actif", "suspendu", "desactive"] as const).map((ongletPossible) => (
          <button key={ongletPossible} type="button" role="tab" aria-selected={onglet === ongletPossible}
            className={onglet === ongletPossible ? "onglet onglet-actif bouton-lien" : "onglet bouton-lien"} onClick={() => { setOnglet(ongletPossible); liste.allerA(1); }}>
            {libellesEtat[ongletPossible]}s ({comptes.filter((compte) => etatCompte(compte) === ongletPossible).length})
          </button>
        ))}
      </div>

      <div className="filtres-journal">
        <div className="filtre">
          <label htmlFor={rechercheId} className="recherche-label">Rechercher</label>
          <input id={rechercheId} type="search" placeholder="Nom, rôle, identifiant ou e-mail" value={recherche}
            onChange={(evenement) => { setRecherche(evenement.target.value); liste.allerA(1); }} />
        </div>
        <BoutonTri {...liste.tri} />
      </div>

      {liste.visibles.length > 0 ? (
        <ul key={`${onglet}-${liste.cle}`} className="demandes liste-paginee">
          {liste.visibles.map((compte) => (
            <CarteCompte key={compte.id} compte={compte} onModifier={() => setEdition(compte)}
              onActiver={(actif) => (actif ? confirmerReactivation(compte) : compte.role === "agent" ? setABloquer(compte) : setADesactiver(compte))}
              onRenvoyerIdentifiant={() => renvoyerIdentifiant(compte)} />
          ))}
        </ul>
      ) : (
        <Vide>{terme ? "Aucun compte ne correspond à cette recherche." : `Aucun compte ${libellesEtat[onglet].toLowerCase()}.`}</Vide>
      )}
      <Pagination {...liste.pagination} libelle="comptes" />

      <FenetreCompte
        compte={edition}
        onFermer={() => setEdition(null)}
        onEnregistrer={(valeurs) => {
          if (edition === "nouveau") {
            const compte: Compte = { id: nouvelIdCompte(), identifiant: genererIdentifiant(valeurs), ...valeurs, actif: true, beneficiaires: 0,
              derniereConnexion: "jamais", creeLe: formatDateLongue.format(new Date()) };
            enregistrerCompte(compte);
            // Ouvrir la page où le nouveau compte apparaît, selon le tri choisi (recherche effacée).
            const position = trierParDate([...comptes.filter((existant) => existant.actif), compte], (existant) => existant.creeLe, liste.tri.ordre)
              .findIndex((existant) => existant.id === compte.id);
            setOnglet("actif");
            setRecherche("");
            liste.allerA(Math.floor(position / PAR_PAGE) + 1);
            setRetour(`Compte créé pour ${nomCompte(compte)}. Identifiant de connexion : ${compte.identifiant}, envoyé avec l'invitation à ${compte.email}.`);
          } else if (edition) {
            changer(edition, valeurs, `Le compte de ${nomCompte(valeurs)} a été mis à jour.`);
          }
          setEdition(null);
        }}
      />

      <FenetreConfirmation
        ouvert={aDesactiver !== null}
        titre="Désactiver ce compte ?"
        caseAConfirmer={aDesactiver ? `Je confirme la désactivation du compte de ${nomCompte(aDesactiver)}` : ""}
        libelleConfirmer="Désactiver le compte"
        danger
        onFermer={() => setADesactiver(null)}
        onConfirmer={() => {
          if (aDesactiver) changer(aDesactiver, { actif: false }, `Le compte de ${nomCompte(aDesactiver)} est désactivé.`);
          setADesactiver(null);
        }}
      >
        {aDesactiver && (
          <p>
            <strong>{nomCompte(aDesactiver)}</strong> ne pourra plus se connecter. Son historique est conservé,
            et le compte pourra être réactivé.
          </p>
        )}
      </FenetreConfirmation>

      {confirmation.fenetre}
      <FenetreBlocage compte={aBloquer} onFermer={() => setABloquer(null)}
        onSuspendu={(message) => { setRetour(message); setABloquer(null); setOnglet("suspendu"); liste.allerA(1); }} />
    </>
  );
}
