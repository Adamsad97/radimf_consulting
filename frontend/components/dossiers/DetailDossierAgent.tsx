"use client";

import Link from "next/link";
import { useState } from "react";
import FenetreCloture from "@/components/dossiers/FenetreCloture";
import FenetreTransfert from "@/components/dossiers/FenetreTransfert";
import NotesTransmission from "@/components/dossiers/NotesTransmission";
import SectionAvis from "@/components/dossiers/SectionAvis";
import SectionComptesRendus from "@/components/dossiers/SectionComptesRendus";
import SectionEtapes from "@/components/dossiers/SectionEtapes";
import SectionObservations from "@/components/dossiers/SectionObservations";
import SectionPieces from "@/components/dossiers/SectionPieces";
import SectionSuivis from "@/components/dossiers/SectionSuivis";
import LigneInfo from "@/components/ui/LigneInfo";
import Message from "@/components/ui/Message";
import { AGENT_CONNECTE, aujourdhuiFormate, dansNJours, DELAI_RELANCE_JOURS, type DossierAgent, enregistrerDossier, enSuppleance, nomAgentDossier, nomResponsable, nouvelIdDossier, transfererDossier } from "@/lib/dossiers-agent";
import { agentsAffectables } from "@/lib/affectations";
import { nomCompte } from "@/lib/comptes";
import { inscrireJournal } from "@/lib/journal";

import SectionComplementaires from "@/components/dossiers/SectionComplementaires";
import LienRetour from "@/components/ui/LienRetour";
import IconeChevron from "@/components/icones/IconeChevron";
/**
 * Dossier vu par l'agent : étapes, pièces, suivi, observations, comptes rendus, clôture.
 * En « lecture » (dossier d'un collègue partagé pour avis) : consultation seule, plus son avis.
 * Aucune modification réelle tant que le back-end n'est pas branché.
 */
export default function DetailDossierAgent({ dossier: initial, lecture = false }: { dossier: DossierAgent; lecture?: boolean }) {
  const [dossier, setDossier] = useState(initial);
  const [retour, setRetour] = useState<string | null>(null);
  const [cloture, setCloture] = useState(false);
  const [transfert, setTransfert] = useState(false);
  /** Nom de l'agent qui a repris le dossier : l'agent actuel n'y a plus accès. */
  const [transfereA, setTransfereA] = useState<string | null>(null);
  const enCours = dossier.statut === "en-cours";
  // Un agent invité pour avis ne modifie jamais le dossier d'un collègue.
  const modifiable = enCours && !lecture;
  const suppleance = enSuppleance(dossier);

  /** Met à jour une partie du dossier et affiche une confirmation. */
  function mettreAJour(changements: Partial<DossierAgent>, message: string) {
    // TODO : enregistrer la modification via l'API (journal d'activité).
    setDossier((dossierPrecedent) => {
      const nouveau = { ...dossierPrecedent, ...changements };
      enregistrerDossier(nouveau);
      return nouveau;
    });
    setRetour(message);
  }

  /** Demande d'une ou plusieurs pièces : rattachées à l'étape en cours, avec une relance automatique. */
  function demanderPieces(noms: string[]) {
    const etape = dossier.etapes.find((etapeDeLaListe) => etapeDeLaListe.etat === "en-cours");
    if (!etape || noms.length === 0) return;
    const relance = dansNJours(DELAI_RELANCE_JOURS);
    // TODO : l'API notifie le bénéficiaire et programme la relance.
    mettreAJour(
      {
        pieces: [...dossier.pieces, ...noms.map((nom) => ({ id: nouvelIdDossier("p"), etapeId: etape.id, nom, etat: "a-envoyer" as const }))],
        suivis: [
          ...noms.map((nom) => ({ id: nouvelIdDossier("s"), date: relance, action: `Relancer le bénéficiaire pour « ${nom} »`, fait: false })),
          ...dossier.suivis,
        ],
      },
      noms.length > 1
        ? `${noms.length} documents demandés. Le bénéficiaire est prévenu ; relance programmée le ${relance}.`
        : `Document demandé : « ${noms[0]} ». Le bénéficiaire est prévenu ; relance programmée le ${relance}.`,
    );
  }

  function cloturer(resume: string) {
    const date = aujourdhuiFormate();
    mettreAJour(
      {
        statut: "cloture",
        etapes: dossier.etapes.map((etape) => (etape.etat === "faite" ? etape : { ...etape, etat: "faite", date: etape.date ?? date })),
        comptesRendus: [{ id: nouvelIdDossier("c"), date, titre: "Clôture de l'accompagnement", contenu: resume }, ...dossier.comptesRendus],
      },
      "Accompagnement clôturé. Le bénéficiaire a été informé.",
    );
    setCloture(false);
  }

  function transferer(agentId: string, note: string, prevenirBeneficiaire: boolean) {
    const agent = agentsAffectables().find((agentDeLaListe) => agentDeLaListe.id === agentId);
    const nom = agent ? nomCompte(agent) : "un autre agent";
    // TODO : l'API prévient le nouvel agent, et le bénéficiaire si demandé.
    transfererDossier(dossier, agentId, { id: nouvelIdDossier("t"), date: aujourdhuiFormate(), expediteur: nomAgentDossier(AGENT_CONNECTE), destinataire: nom, note });
    inscrireJournal({ auteur: nomAgentDossier(AGENT_CONNECTE), role: "agent", type: "dossier",
      action: `Dossier transféré à ${nom} (note de transmission jointe${prevenirBeneficiaire ? ", bénéficiaire prévenu" : ""})`,
      objet: `${dossier.reference} · ${dossier.beneficiaireNom}` });
    setTransfert(false);
    setTransfereA(nom);
  }

  // Après le transfert, le dossier n'est plus accessible à l'agent qui l'a transmis.
  if (transfereA) {
    return (
      <>
        <h2>Dossier transféré</h2>
        <Message type="succes">
          Le dossier {dossier.reference} ({dossier.beneficiaireNom}) est désormais suivi par {transfereA}, avec
          votre note de transmission. Vous n&apos;y avez plus accès.
        </Message>
        <Link href="/espace-pro/dossiers" className="btn">
          Retour à mes dossiers
        </Link>
      </>
    );
  }

  return (
    <>
      <LienRetour href="/espace-pro/dossiers">Dossiers</LienRetour>
      <h2>{dossier.titre}</h2>
      {suppleance && (
        <Message type="info">
          Vous reprenez ce dossier pendant la suspension de <strong>{nomAgentDossier(dossier.agentId)}</strong>, qui en reste
          responsable. Vos actions sont inscrites au journal.
        </Message>
      )}
      {lecture && (
        <Message type="info">
          Dossier suivi par <strong>{nomResponsable(dossier)}</strong>, partagé avec vous pour avis : consultation
          seule. Donnez votre avis dans « Avis des collègues ».
        </Message>
      )}
      <NotesTransmission transmissions={dossier.transmissions} />
      {retour && <Message type="succes">{retour}</Message>}

      <LigneInfo label="Référence">
        <strong>{dossier.reference}</strong>
      </LigneInfo>
      <LigneInfo label="Bénéficiaire">
        {lecture || suppleance ? (
          // Bénéficiaire d'un collègue : pas d'accès à sa fiche.
          <strong>{dossier.beneficiaireNom}</strong>
        ) : (
          <Link href={`/espace-pro/beneficiaires/${dossier.beneficiaireId}`} className="lien-fort">
            {dossier.beneficiaireNom}
            <IconeChevron sens="droite" className="icon icon-apres" />
          </Link>
        )}
      </LigneInfo>
      <LigneInfo label="Ouvert le">
        <strong>{dossier.ouverture}</strong>
      </LigneInfo>
      <LigneInfo label="Statut">
        <span className={enCours ? "pill" : "pill pill-neutre"}>{enCours ? "En cours" : "Clôturé"}</span>
      </LigneInfo>
      {/* Transfert et clôture : décisions du responsable (ou de l'administrateur), pas du suppléant. */}
      {modifiable && !suppleance && (
        <div className="booking-actions">
          <button type="button" className="btn btn-outline" onClick={() => setTransfert(true)}>
            Transférer à un autre agent
          </button>
          <button type="button" className="btn btn-outline-danger" onClick={() => setCloture(true)}>
            Clôturer l&apos;accompagnement
          </button>
        </div>
      )}

      <SectionAvis partage={dossier.partage} avis={dossier.avis} responsable={!lecture} actif={enCours}
        onPartage={(partage, message) => {
          mettreAJour({ partage }, message);
          inscrireJournal({ auteur: nomAgentDossier(AGENT_CONNECTE), role: "agent", type: "dossier",
            action: partage.mode === "prive" ? "Partage pour avis arrêté"
              : partage.mode === "tous" ? "Dossier partagé pour avis avec tous les agents"
              : `Dossier partagé pour avis avec ${partage.agents.map(nomAgentDossier).join(", ")}`,
            objet: `${dossier.reference} · ${dossier.beneficiaireNom}` });
        }}
        onAvis={(avis, message) => {
          mettreAJour({ avis }, message);
          inscrireJournal({ auteur: nomAgentDossier(AGENT_CONNECTE), role: "agent", type: "dossier",
            action: lecture ? "Avis donné sur un dossier partagé" : "Réponse aux avis des collègues",
            objet: `${dossier.reference} · ${dossier.beneficiaireNom}` });
        }} />
      <SectionEtapes etapes={dossier.etapes} pieces={dossier.pieces} modifiable={modifiable}
        onChange={(etapes, message) => mettreAJour({ etapes }, message)} />
      <SectionPieces pieces={dossier.pieces} etapes={dossier.etapes} aUnCompte={dossier.aUnCompte}
        modifiable={modifiable} typeId={dossier.typeId} onChange={(pieces, message) => mettreAJour({ pieces }, message)} onDemander={demanderPieces} />
      <SectionComplementaires reference={dossier.reference} />
      <SectionSuivis suivis={dossier.suivis} modifiable={modifiable} onChange={(suivis, message) => mettreAJour({ suivis }, message)} />
      <SectionObservations observations={dossier.observations} modifiable={modifiable}
        onChange={(observations, message) => mettreAJour({ observations }, message)} />
      <SectionComptesRendus comptesRendus={dossier.comptesRendus} modifiable={modifiable}
        onChange={(comptesRendus, message) => mettreAJour({ comptesRendus }, message)} />

      <FenetreCloture ouvert={cloture} onFermer={() => setCloture(false)} onCloturer={cloturer} />
      <FenetreTransfert ouvert={transfert} beneficiaireNom={dossier.beneficiaireNom} agentActuel={dossier.agentId}
        onFermer={() => setTransfert(false)} onTransferer={transferer} />
    </>
  );
}
