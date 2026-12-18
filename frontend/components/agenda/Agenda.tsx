"use client";

import { useState } from "react";
import EnteteSemaine from "@/components/agenda/EnteteSemaine";
import FenetreRdvAgent, { type Actions } from "@/components/agenda/FenetreRdvAgent";
import GrilleSemaine from "@/components/agenda/GrilleSemaine";
import { VueAgenda } from "@/components/agenda/VueAgenda";
import Message from "@/components/ui/Message";
import { joursSemaine, libellesStatutAgent, nomAgent, rdvsDeLAgent, type RdvAgent } from "@/lib/agenda";
import { ajouterJours, debutSemaine, depuisDateIso, versDateIso } from "@/lib/dates";
import { jourLong } from "@/lib/rendez-vous";
import { finirPhrase } from "@/lib/texte";

type Props = {
  /** Date et heure de la visite (ISO), fournies par le serveur. */
  maintenant: string;
  /** Agent dont l'agenda est affiché (par défaut, l'agent connecté). */
  agentId?: string;
  /** Affiché dans l'espace administrateur (intervention à la demande d'un agent). */
  vueAdmin?: boolean;
  /** Rendez-vous dont la fiche s'ouvre d'emblée (lien depuis le tableau de bord). */
  rdvOuvert?: string;
};

/**
 * Agenda d'un agent : vue semaine et gestion des rendez-vous.
 * Aucun changement réel tant que le back-end n'est pas branché.
 */
export default function Agenda({ maintenant: maintenantIso, agentId = "moi", vueAdmin = false, rdvOuvert }: Props) {
  const maintenant = new Date(maintenantIso);
  const semaineActuelle = debutSemaine(maintenant);
  // Fiche demandée par le lien : l'agenda s'ouvre sur sa semaine, fiche affichée.
  const [rdvInitial] = useState(() => rdvsDeLAgent().find((rdv) => rdv.id === rdvOuvert && rdv.agentId === agentId) ?? null);
  const [lundi, setLundi] = useState(() => (rdvInitial ? debutSemaine(depuisDateIso(rdvInitial.date)) : semaineActuelle));
  const [rdvs, setRdvs] = useState<RdvAgent[]>(rdvsDeLAgent);
  const [ouvert, setOuvert] = useState<RdvAgent | null>(rdvInitial);
  const [retour, setRetour] = useState<string | null>(null);

  // Rendez-vous de l'agent affiché (un rendez-vous réaffecté quitte son agenda).
  const mesRdvs = rdvs.filter((rdv) => rdv.agentId === agentId);
  const semaine = new Set(joursSemaine(lundi).map(versDateIso));
  const nombre = mesRdvs.filter((rdv) => semaine.has(rdv.date) && rdv.statut !== "annule").length;

  function modifier(id: string, changements: Partial<RdvAgent>, message: string) {
    // TODO : enregistrer la modification via l'API (bénéficiaire et agents notifiés ;
    // une intervention de l'administrateur est inscrite au journal d'activité).
    setRdvs((liste) => liste.map((rdv) => (rdv.id === id ? { ...rdv, ...changements } : rdv)));
    setRetour(message);
    setOuvert(null);
  }

  const actions: Actions = {
    deplacer: (rdv, jour, heure) =>
      modifier(rdv.id, { date: versDateIso(jour), heure }, `Rendez-vous avec ${rdv.beneficiaire.nom} déplacé au ${jourLong(jour)} à ${heure}.`),
    reaffecter: (rdv, agentId) =>
      modifier(rdv.id, { agentId }, finirPhrase(`Rendez-vous avec ${rdv.beneficiaire.nom} réaffecté à ${nomAgent(agentId, vueAdmin)}`)),
    annuler: (rdv, motif) =>
      modifier(rdv.id, { statut: "annule", motifAnnulation: motif }, `Rendez-vous avec ${rdv.beneficiaire.nom} annulé (${motif}).`),
    statut: (rdv, statut) =>
      modifier(rdv.id, { statut }, `Rendez-vous avec ${rdv.beneficiaire.nom} marqué « ${libellesStatutAgent[statut].toLowerCase()} ».`),
  };

  return (
    <VueAgenda value={vueAdmin ? "admin" : "agent"}>
      {retour && <Message type="succes">{retour}</Message>}
      <EnteteSemaine
        lundi={lundi}
        nombre={nombre}
        onPrecedente={() => setLundi(ajouterJours(lundi, -7))}
        onActuelle={() => setLundi(semaineActuelle)}
        onSuivante={() => setLundi(ajouterJours(lundi, 7))}
        liensAgent={!vueAdmin}
      />
      <GrilleSemaine lundi={lundi} aujourdhui={versDateIso(maintenant)} rdvs={mesRdvs} onOuvrir={setOuvert} />
      <FenetreRdvAgent rdv={ouvert} maintenant={maintenant} actions={actions} onFermer={() => setOuvert(null)} />
    </VueAgenda>
  );
}
