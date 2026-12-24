"use client";

import Link from "next/link";
import { useState } from "react";
import FenetreCoordonnees from "@/components/beneficiaires/FenetreCoordonnees";
import HistoriqueAccompagnements from "@/components/beneficiaires/HistoriqueAccompagnements";
import DonneeMasquee from "@/components/ui/DonneeMasquee";
import LigneInfo from "@/components/ui/LigneInfo";
import Message from "@/components/ui/Message";
import { useConfirmation } from "@/components/ui/useConfirmation";
import Vide from "@/components/ui/Vide";
import { NON_AFFECTES, nomAgentAffecte } from "@/lib/affectations";
import { useAffectations } from "@/lib/affectations-memoire";
import { positionDe, quandSession } from "@/lib/ateliers";
import { useSessions } from "@/lib/ateliers-memoire";
import { nomComplet, type Beneficiaire } from "@/lib/beneficiaires";
import { corrigerCoordonnees, useCoordonneesCorrigees } from "@/lib/beneficiaires-memoire";
import { emailMasque } from "@/lib/comptes";
import { formatDateLongue } from "@/lib/dates";
import { AGENT_CONNECTE, nomAgentDossier, tousLesDossiers } from "@/lib/dossiers-agent";
import type { EvenementHistorique } from "@/lib/fiche-beneficiaire";
import { inscrireJournal } from "@/lib/journal";
import { telechargerJson } from "@/lib/telechargement";
import { telephoneMasque } from "@/lib/texte";
import LienRetour from "@/components/ui/LienRetour";

/**
 * Fiche d'un bénéficiaire vue par l'administrateur : coordonnées (masquées, modifiables), agent référent (réaffectation),
 * TOUS ses dossiers quel que soit l'agent, ateliers suivis et historique ; données personnelles (RGPD) : export et anonymisation.
 */
export default function FicheBeneficiaireAdmin({ beneficiaire: initial, historique }: { beneficiaire: Beneficiaire; historique: EvenementHistorique[] }) {
  const beneficiaire = useCoordonneesCorrigees()(initial);
  const [edition, setEdition] = useState(false);
  const [retour, setRetour] = useState<string | null>(null);
  const confirmation = useConfirmation();
  const journal = (action: string) => inscrireJournal({ auteur: "Vous", role: "admin", type: "compte", action, objet: nomComplet(beneficiaire) });
  const agent = useAffectations()[beneficiaire.id] ?? NON_AFFECTES;
  const dossiers = tousLesDossiers().filter((dossier) => dossier.beneficiaireId === beneficiaire.id);
  const ateliers = useSessions().filter((session) => positionDe(session, beneficiaire.id) >= 0);
  // L'historique fictif est écrit du point de vue de l'agent connecté (« Vous ») : ici, on nomme l'agent.
  const evenements = historique.map((evenement) => (evenement.agent === "Vous" ? { ...evenement, agent: nomAgentDossier(AGENT_CONNECTE) } : evenement));

  /** Droit d'accès et de portabilité : tout ce que la plateforme garde sur la personne, dans un fichier. TODO : export complet par l'API. */
  function exporter() {
    telechargerJson(`donnees-${beneficiaire.id}.json`, {
      exporteLe: formatDateLongue.format(new Date()),
      coordonnees: { prenoms: beneficiaire.prenoms, nom: beneficiaire.nom, telephone: beneficiaire.telephone, email: beneficiaire.email, compteEnLigne: beneficiaire.aUnCompte },
      agentReferent: agent === NON_AFFECTES ? null : nomAgentAffecte(agent),
      dossiers: dossiers.map(({ reference, titre, statut, etapes }) => ({ reference, titre, statut, etapes: etapes.map(({ titre: etape, etat, date }) => ({ etape, etat, date })) })),
      ateliers: ateliers.map((session) => ({ titre: session.titre, quand: quandSession(session), lieu: session.lieu })),
      historique: evenements,
    });
    journal("Données d'un bénéficiaire exportées (RGPD)");
    setRetour("Le fichier des données personnelles a été téléchargé.");
  }

  /** Droit à l'effacement : nom et coordonnées effacés ; dossiers et rendez-vous gardés sans rien qui permette de reconnaître la personne. */
  function anonymiser() {
    // TODO : l'API anonymise partout (dossiers, rendez-vous, messages, ateliers, journal) et supprime les pièces.
    corrigerCoordonnees(beneficiaire.id, { prenoms: "Bénéficiaire", nom: "anonymisé", telephone: "", email: "", anonymiseLe: formatDateLongue.format(new Date()) });
    journal("Fiche d'un bénéficiaire anonymisée (RGPD)");
    setRetour("La fiche a été anonymisée.");
  }

  return (
    <>
      <LienRetour href="/espace-admin/beneficiaires">Bénéficiaires</LienRetour>
      <h2>{nomComplet(beneficiaire)}</h2>
      {retour && <Message type="succes">{retour}</Message>}

      <h3>Coordonnées</h3>
      <LigneInfo label="Téléphone">
        {beneficiaire.anonymiseLe ? <strong>Effacé</strong> : (
          <span className="compte-donnee">
            <DonneeMasquee valeur={beneficiaire.telephone} masque={telephoneMasque(beneficiaire.telephone)}
              description={`le téléphone de ${nomComplet(beneficiaire)}`} onAfficher={() => journal("Téléphone d'un bénéficiaire affiché")} />
          </span>
        )}
      </LigneInfo>
      <LigneInfo label="E-mail">
        {beneficiaire.anonymiseLe ? <strong>Effacé</strong> : beneficiaire.email ? (
          <span className="compte-donnee">
            <DonneeMasquee valeur={beneficiaire.email} masque={emailMasque(beneficiaire.email)}
              description={`l'e-mail de ${nomComplet(beneficiaire)}`} onAfficher={() => journal("E-mail d'un bénéficiaire affiché")} />
          </span>
        ) : <strong>Non renseigné</strong>}
      </LigneInfo>
      <LigneInfo label="Compte">
        <span className={beneficiaire.aUnCompte ? "pill" : "pill pill-neutre"}>{beneficiaire.aUnCompte ? "Compte en ligne" : "Sans compte"}</span>
      </LigneInfo>
      {!beneficiaire.email && !beneficiaire.anonymiseLe && (
        <Message type="info">Sans e-mail : aucun message automatique ni inscription aux ateliers ; l&apos;agence prévient cette personne par téléphone.</Message>
      )}
      {!beneficiaire.anonymiseLe && (
        <div className="booking-actions">
          <button type="button" className="btn btn-outline" onClick={() => { setEdition(true); setRetour(null); }}>Modifier les coordonnées</button>
        </div>
      )}

      <h3 className="section-titre">Agent référent</h3>
      <LigneInfo label={agent === NON_AFFECTES ? "Non affecté" : nomAgentAffecte(agent)}>
        <Link href={`/espace-admin/affectations/${agent}`} className="file-action">{agent === NON_AFFECTES ? "Affecter" : "Réaffecter"}</Link>
      </LigneInfo>

      <h3 className="section-titre">Dossiers</h3>
      {dossiers.length > 0 ? (
        <ul className="demandes">
          {dossiers.map((dossier) => (
            <li key={dossier.reference} className="demande">
              <span className="file-infos">
                <span className="file-name">{dossier.titre}</span>
                <span className="file-meta">{dossier.reference} · {nomAgentDossier(dossier.agentId)}</span>
              </span>
              <span className={dossier.statut === "en-cours" ? "pill" : "pill pill-neutre"}>{dossier.statut === "en-cours" ? "En cours" : "Clôturé"}</span>
            </li>
          ))}
        </ul>
      ) : (
        <Vide>Aucun dossier.</Vide>
      )}

      <h3 className="section-titre">Ateliers</h3>
      {ateliers.length > 0 ? (
        <ul className="demandes">
          {ateliers.map((session) => {
            const participant = session.participants[positionDe(session, beneficiaire.id)];
            const etat = session.annulee ? "Session annulée" : positionDe(session, beneficiaire.id) >= session.places ? "Liste d'attente"
              : participant.presence === "present" ? "Présent(e)" : participant.presence === "absent" ? "Absent(e)" : "Inscrit(e)";
            return (
              <li key={session.id} className="demande">
                <span className="file-infos">
                  <span className="file-name">{session.titre}</span>
                  <span className="file-meta">{quandSession(session)}</span>
                </span>
                <span className="pill pill-neutre">{etat}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <Vide>Aucun atelier.</Vide>
      )}

      <h3 className="section-titre">Historique des accompagnements</h3>
      <HistoriqueAccompagnements evenements={evenements} />

      <h3 className="section-titre">Données personnelles (RGPD)</h3>
      {beneficiaire.anonymiseLe ? (
        <Message type="info">
          Fiche anonymisée le {beneficiaire.anonymiseLe} : nom et coordonnées effacés. Les dossiers et rendez-vous restent dans les
          statistiques, sans rien qui permette de reconnaître la personne.
        </Message>
      ) : (
        <>
          <p className="hint">À la demande de la personne : lui remettre ses données, ou les effacer.</p>
          <div className="booking-actions">
            <button type="button" className="btn btn-outline" onClick={exporter}>Exporter ses données</button>
            <button type="button" className="btn btn-outline-danger" onClick={() => confirmation.demander({
              titre: "Anonymiser cette fiche ?", libelleConfirmer: "Anonymiser",
              texte: "Le nom et les coordonnées seront effacés définitivement : on ne pourra plus contacter cette personne ni la retrouver. Les dossiers et rendez-vous restent dans les statistiques, anonymes. Cette action ne peut pas être annulée.",
              caseAConfirmer: `Je confirme l'anonymisation de la fiche de ${nomComplet(beneficiaire)}`, action: anonymiser,
            })}>Anonymiser la fiche</button>
          </div>
        </>
      )}
      {confirmation.fenetre}

      <FenetreCoordonnees ouvert={edition} coordonnees={beneficiaire} onFermer={() => setEdition(false)}
        onEnregistrer={(coordonnees) => {
          corrigerCoordonnees(beneficiaire.id, coordonnees);
          journal("Coordonnées d'un bénéficiaire modifiées");
          setEdition(false);
          setRetour("Les coordonnées ont été mises à jour.");
        }} />
    </>
  );
}
