"use client";

import Link from "next/link";
import { useId, useState } from "react";
import FenetreCorrectionAdresse from "@/components/admin/FenetreCorrectionAdresse";
import BoutonTri from "@/components/ui/BoutonTri";
import Fenetre from "@/components/ui/Fenetre";
import LigneInfo from "@/components/ui/LigneInfo";
import Message from "@/components/ui/Message";
import Pagination from "@/components/ui/Pagination";
import { useConfirmation } from "@/components/ui/useConfirmation";
import { useListe } from "@/components/ui/useListe";
import Vide from "@/components/ui/Vide";
import { corrigerCoordonnees } from "@/lib/beneficiaires-memoire";
import { emailMasque } from "@/lib/comptes";
import { dateHeureLisible, maintenantIso } from "@/lib/dates";
import { annulerEnvoi, libellesStatutEnvoi, renvoyer, type Envoi, type StatutEnvoi } from "@/lib/envois";
import { useEnvois } from "@/lib/envois-memoire";
import { inscrireJournal } from "@/lib/journal";
import { normaliser } from "@/lib/texte";

type Onglet = "tous" | "echec" | "attente" | "envoye";
const libellesOnglet: Record<Onglet, string> = { tous: "Tous", echec: "Échecs", attente: "En attente", envoye: "Envoyés" };
const classesStatut: Record<StatutEnvoi, string> = { envoye: "pill", attente: "pill pill-a-faire", echec: "pill pill-erreur", annule: "pill pill-neutre" };

/**
 * Suivi des e-mails envoyés : remis, en attente, en échec (avec le motif) ; corriger l'adresse et renvoyer un message en échec,
 * annuler un message encore en attente, voir son contenu. Du plus récent au plus ancien, 5 par page.
 */
export default function SuiviEnvois() {
  const ids = { recherche: useId(), type: useId(), titre: useId() };
  const envois = useEnvois();
  const [onglet, setOnglet] = useState<Onglet>("tous");
  const [recherche, setRecherche] = useState("");
  const [type, setType] = useState("tous");
  const [ouvert, setOuvert] = useState<Envoi | null>(null);
  const [aCorriger, setACorriger] = useState<Envoi | null>(null);
  const [retour, setRetour] = useState<string | null>(null);
  const confirmation = useConfirmation();
  const terme = normaliser(recherche);
  const compter = (ongletVise: Onglet) => envois.filter((envoi) => ongletVise === "tous" || envoi.statut === ongletVise).length;
  const liste = useListe(
    envois.filter((envoi) => (onglet === "tous" || envoi.statut === onglet) && (type === "tous" || envoi.type === type) &&
      normaliser(`${envoi.destinataire} ${envoi.adresse} ${envoi.objet}`).includes(terme)),
    { parPage: 5, dateDe: (envoi) => envoi.quand },
  );
  const journal = (action: string, envoi: Envoi) =>
    inscrireJournal({ auteur: "Vous", role: "admin", type: "e-mail", action, objet: `${envoi.objet} · ${envoi.destinataire}` });

  function relancer(envoi: Envoi) {
    renvoyer(envoi, maintenantIso());
    journal("E-mail renvoyé", envoi);
    setRetour(`Le message à ${envoi.destinataire} est reparti : il reste « En attente » jusqu'à sa remise.`);
  }

  return (
    <>
      {retour && <Message type="succes">{retour}</Message>}
      <div className="onglets" role="tablist" aria-label="Statut des envois">
        {(Object.keys(libellesOnglet) as Onglet[]).map((ongletPossible) => (
          <button key={ongletPossible} type="button" role="tab" aria-selected={onglet === ongletPossible}
            className={onglet === ongletPossible ? "onglet onglet-actif bouton-lien" : "onglet bouton-lien"}
            onClick={() => { setOnglet(ongletPossible); liste.allerA(1); }}>
            {libellesOnglet[ongletPossible]} ({compter(ongletPossible)})
          </button>
        ))}
      </div>

      <div className="filtres-journal">
        <div className="filtre">
          <label htmlFor={ids.recherche} className="recherche-label">Rechercher</label>
          <input id={ids.recherche} type="search" placeholder="Destinataire, adresse, objet…" value={recherche}
            onChange={(evenement) => { setRecherche(evenement.target.value); liste.allerA(1); }} />
        </div>
        <div className="filtre">
          <label htmlFor={ids.type} className="recherche-label">Type de message</label>
          <select id={ids.type} value={type} onChange={(evenement) => { setType(evenement.target.value); liste.allerA(1); }}>
            <option value="tous">Tous les types</option>
            {[...new Set(envois.map((envoi) => envoi.type))].sort().map((typePossible) => <option key={typePossible}>{typePossible}</option>)}
          </select>
        </div>
        <BoutonTri {...liste.tri} />
      </div>

      {liste.visibles.length > 0 ? (
        <ul key={`${onglet}-${liste.cle}`} className="demandes liste-paginee">
          {liste.visibles.map((envoi) => (
            <li key={envoi.id} className={`demande envoi envoi-${envoi.statut}`}>
              <span className="file-infos">
                <span className="file-name">{envoi.objet}</span>
                <span className="file-meta">À {envoi.destinataire} ({envoi.adresse}) · {envoi.type}</span>
                <span className="file-meta">
                  {envoi.statut === "attente" ? "Prévu le" : "Le"} {dateHeureLisible(envoi.quand)}
                  {envoi.tentatives > 1 && ` · ${envoi.tentatives} tentatives`}
                </span>
                {envoi.motifEchec && <span className="piece-motif">Motif : {envoi.motifEchec}</span>}
              </span>
              <span className={classesStatut[envoi.statut]}>{libellesStatutEnvoi[envoi.statut]}</span>
              <span className="piece-actions">
                <button type="button" className="file-action" onClick={() => setOuvert(envoi)}>Voir le message</button>
                {envoi.beneficiaireId && <Link href={`/espace-admin/beneficiaires/${envoi.beneficiaireId}`} className="file-action">Fiche</Link>}
                {envoi.statut === "echec" && (
                  <>
                    <button type="button" className="file-action" onClick={() => { setACorriger(envoi); setRetour(null); }}>Corriger l&apos;adresse</button>
                    <button type="button" className="file-action" onClick={() => relancer(envoi)}>Renvoyer</button>
                  </>
                )}
                {envoi.statut === "attente" && (
                  <button type="button" className="file-action file-action-danger" onClick={() => confirmation.demander({
                    titre: "Annuler cet envoi ?", libelleConfirmer: "Annuler l'envoi",
                    texte: `« ${envoi.objet} » ne partira pas vers ${envoi.destinataire}.`,
                    caseAConfirmer: `Je confirme l'annulation de l'envoi à ${envoi.destinataire}`,
                    action: () => {
                      annulerEnvoi(envoi.id);
                      journal("Envoi d'e-mail annulé", envoi);
                      setRetour(`L'envoi à ${envoi.destinataire} est annulé.`);
                    },
                  })}>Annuler l&apos;envoi</button>
                )}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Vide>Aucun e-mail.</Vide>
      )}
      <Pagination {...liste.pagination} libelle="e-mails" />
      {confirmation.fenetre}
      <FenetreCorrectionAdresse envoi={aCorriger} onFermer={() => setACorriger(null)}
        onCorriger={(adresse) => {
          if (!aCorriger) return;
          if (aCorriger.beneficiaireId) corrigerCoordonnees(aCorriger.beneficiaireId, { email: adresse });
          renvoyer(aCorriger, maintenantIso(), emailMasque(adresse));
          journal("Adresse e-mail corrigée, message renvoyé", aCorriger);
          setRetour(`Adresse de ${aCorriger.destinataire} corrigée${aCorriger.beneficiaireId ? " (aussi sur sa fiche)" : ""} : le message est reparti.`);
          setACorriger(null);
        }} />

      <Fenetre ouvert={ouvert !== null} onFermer={() => setOuvert(null)} titreId={ids.titre}>
        {ouvert && (
          <>
            <h2 id={ids.titre}>{ouvert.objet}</h2>
            <LigneInfo label="Destinataire"><strong>{ouvert.destinataire} ({ouvert.adresse})</strong></LigneInfo>
            <LigneInfo label="Message"><strong>{ouvert.type}</strong></LigneInfo>
            <LigneInfo label="État"><span className={classesStatut[ouvert.statut]}>{libellesStatutEnvoi[ouvert.statut]}</span></LigneInfo>
            <p className="envoi-corps">{ouvert.corps}</p>
            <div className="booking-actions">
              <button type="button" className="btn btn-outline" onClick={() => setOuvert(null)}>Fermer</button>
            </div>
          </>
        )}
      </Fenetre>
    </>
  );
}
