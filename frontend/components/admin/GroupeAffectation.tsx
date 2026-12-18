"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import BarreReaffectation from "@/components/admin/BarreReaffectation";
import FenetreReaffectation from "@/components/admin/FenetreReaffectation";
import type { NouveauRdv } from "@/components/admin/LigneSansRdv";
import type { Transfert } from "@/components/admin/LigneTransfert";
import ListeAffectation from "@/components/admin/ListeAffectation";
import Message from "@/components/ui/Message";
import { NON_AFFECTES, agentsAffectables, nomAgentAffecte } from "@/lib/affectations";
import { beneficiairesConnus, confier, retenirRecapitulatif, useAffectations } from "@/lib/affectations-memoire";
import { agendaDuCompte, ajouterRdv, rdvsAVenir, transfererRdv } from "@/lib/agenda";
import { nomComplet } from "@/lib/beneficiaires";
import { creneauLibre } from "@/lib/creneaux-agent";
import { consultationDuRdv, type Periode, periodeReservable } from "@/lib/rendez-vous";

import { etatCompte } from "@/lib/comptes";
/**
 * Bénéficiaires d'un agent (ou non affectés) et réaffectation, avec transfert
 * des rendez-vous à venir selon les créneaux libres du nouvel agent.
 * Une fois confirmée, retour à la page d'ensemble avec le message de confirmation.
 */
export default function GroupeAffectation({ groupe }: { groupe: string }) {
  const router = useRouter();
  const parametres = useSearchParams();
  const agentGroupe = groupe === NON_AFFECTES ? null : groupe;
  const affectations = useAffectations();
  const beneficiaires = beneficiairesConnus().filter((beneficiaire) => (affectations[beneficiaire.id] ?? null) === agentGroupe);
  const preSelection = parametres.get("selection");
  const [selection, setSelection] = useState<Set<string>>(
    () => new Set(preSelection && beneficiaires.some((beneficiaire) => beneficiaire.id === preSelection) ? [preSelection] : []),
  );
  const agents = agentsAffectables();
  const destinations = agents.filter((agent) => agent.actif && agent.id !== agentGroupe);
  const [destination, setDestination] = useState(destinations[0]?.id ?? "");
  const compte = agents.find((agent) => agent.id === agentGroupe);
  // Départ définitif : l'agent ne reviendra pas, ses rendez-vous partent avec ses bénéficiaires.
  const transfertObligatoire = compte !== undefined && etatCompte(compte) === "desactive";
  const [transfererChoisi, setTransfererChoisi] = useState(true);
  const transferer = agentGroupe !== null && (transfertObligatoire || transfererChoisi);
  const [confirmer, setConfirmer] = useState(false);
  const [transferts, setTransferts] = useState<Transfert[]>([]);
  const [sansRdv, setSansRdv] = useState<{ id: string; nom: string }[]>([]);
  const [nouveaux, setNouveaux] = useState<NouveauRdv[]>([]);
  const [periode, setPeriode] = useState<Periode | null>(null);
  const nombre = selection.size;
  const agendaDestination = agendaDuCompte(destination);

  function ouvrirConfirmation() {
    const maintenant = new Date();
    setPeriode(periodeReservable(maintenant));
    const choisis = beneficiaires.filter((beneficiaire) => selection.has(beneficiaire.id));
    const aTransferer: Transfert[] = [];
    const sans: { id: string; nom: string }[] = [];
    for (const beneficiaire of choisis) {
      const aVenir = transferer && agentGroupe ? rdvsAVenir(beneficiaire.id, agendaDuCompte(agentGroupe), maintenant) : [];
      if (aVenir.length === 0) sans.push({ id: beneficiaire.id, nom: nomComplet(beneficiaire) });
      for (const rdv of aVenir) {
        const libre = creneauLibre(agendaDestination, rdv.date, rdv.heure, consultationDuRdv(rdv).duration);
        // Même créneau présélectionné s'il est libre ; sinon, à choisir dans l'agenda du nouvel agent.
        aTransferer.push({ rdv, libre, retenu: libre ? { date: rdv.date, heure: rdv.heure } : null });
      }
    }
    setTransferts(aTransferer);
    setSansRdv(sans);
    setNouveaux([]);
    setConfirmer(true);
  }

  function reaffecter() {
    confier([...selection], destination);
    const nomDestination = nomAgentAffecte(destination);
    transferts.forEach((transfert) => transfert.retenu && transfererRdv(transfert.rdv.id, agendaDestination, transfert.retenu.date, transfert.retenu.heure));
    nouveaux.forEach((nouveauRdv) => {
      const beneficiaireConcerne = beneficiaires.find((beneficiaire) => beneficiaire.id === nouveauRdv.beneficiaireId);
      if (!beneficiaireConcerne || !nouveauRdv.retenu) return;
      ajouterRdv({
        date: nouveauRdv.retenu.date, heure: nouveauRdv.retenu.heure, consultationId: nouveauRdv.consultationId, agentId: agendaDestination,
        beneficiaireId: beneficiaireConcerne.id, dossier: beneficiaireConcerne.dossier,
        beneficiaire: { nom: nomComplet(beneficiaireConcerne), telephone: beneficiaireConcerne.telephone, email: beneficiaireConcerne.email, aUnCompte: beneficiaireConcerne.aUnCompte },
      });
    });
    retenirRecapitulatif([
      ...transferts.flatMap((transfert) => (transfert.retenu ? [{ nom: transfert.rdv.beneficiaire.nom, ...transfert.retenu, agent: nomDestination }] : [])),
      ...nouveaux.flatMap((nouveauRdv) => (nouveauRdv.retenu ? [{ nom: nouveauRdv.nom, ...nouveauRdv.retenu, agent: nomDestination }] : [])),
    ]);
    const deplaces = transferts.filter((transfert) => transfert.retenu && (transfert.retenu.date !== transfert.rdv.date || transfert.retenu.heure !== transfert.rdv.heure)).length;
    setSelection(new Set());
    setConfirmer(false);
    router.push(
      `/espace-admin/affectations?confies=${nombre}&vers=${destination}&rdv=${transferts.length}&deplaces=${deplaces}&nouveaux=${nouveaux.length}`,
    );
  }

  return (
    <>
      <Link href="/espace-admin/affectations" className="retour">
        ← Affectations
      </Link>
      <h2>{agentGroupe ? `Bénéficiaires suivis par ${nomAgentAffecte(agentGroupe)}` : "Bénéficiaires non affectés"}</h2>
      <p>Cochez les bénéficiaires à confier à un autre agent, puis choisissez cet agent.</p>
      {transfertObligatoire && beneficiaires.length > 0 && (
        <Message type="alerte">Ce compte est désactivé : confiez ses bénéficiaires à un agent actif, avec leurs rendez-vous.</Message>
      )}
      {compte?.suspension && !compte.actif && (
        <Message type="info">
          Compte suspendu : {nomAgentAffecte(compte.suspension.suppleantId)} reprend ses dossiers. Ses bénéficiaires peuvent rester
          rattachés ; il les retrouvera à sa réactivation.
        </Message>
      )}

      <ListeAffectation beneficiaires={beneficiaires} selection={selection} onSelection={setSelection} />
      {beneficiaires.length > 0 && (
        <BarreReaffectation
          nombre={nombre}
          destinations={destinations}
          destination={destination}
          onDestination={setDestination}
          avecRendezVous={agentGroupe !== null}
          transfertObligatoire={transfertObligatoire}
          transfererRdv={transferer}
          onTransfererRdv={setTransfererChoisi}
          onReaffecter={ouvrirConfirmation}
        />
      )}

      <FenetreReaffectation
        ouvert={confirmer}
        nombre={nombre}
        nomSource={nomAgentAffecte(agentGroupe)}
        nomDestination={nomAgentAffecte(destination)}
        agendaDestination={agendaDestination}
        transferts={transferts}
        sansRdv={sansRdv}
        nouveaux={nouveaux}
        periode={periode}
        onTransferts={setTransferts}
        onNouveaux={setNouveaux}
        onConfirmer={reaffecter}
        onFermer={() => setConfirmer(false)}
      />
    </>
  );
}
