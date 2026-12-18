"use client";

import { useId, useState } from "react";
import DetailRdvAgent, { type Action } from "@/components/agenda/DetailRdvAgent";
import FormDeplacer from "@/components/agenda/FormDeplacer";
import FormReaffecter from "@/components/agenda/FormReaffecter";
import FormAnnulation from "@/components/rendez-vous/FormAnnulation";
import Fenetre from "@/components/ui/Fenetre";
import { estPasse, type RdvAgent, type StatutRdvAgent } from "@/lib/agenda";
import { motifsAnnulation } from "@/lib/motifs-annulation";
import { consultationDuRdv, periodeReservable } from "@/lib/rendez-vous";

export type Actions = {
  deplacer: (rdv: RdvAgent, jour: Date, heure: string) => void;
  reaffecter: (rdv: RdvAgent, agentId: string) => void;
  annuler: (rdv: RdvAgent, motif: string) => void;
  statut: (rdv: RdvAgent, statut: StatutRdvAgent) => void;
};

type Props = {
  rdv: RdvAgent | null;
  maintenant: Date;
  actions: Actions;
  onFermer: () => void;
};

/** Fenêtre d'un rendez-vous : fiche, puis déplacement, réaffectation ou annulation. */
export default function FenetreRdvAgent({ rdv, maintenant, actions, onFermer }: Props) {
  const titreId = useId();
  return (
    <Fenetre ouvert={rdv !== null} onFermer={onFermer} titreId={titreId} className="modal modal-large">
      {rdv && (
        <Contenu key={rdv.id} rdv={rdv} titreId={titreId} maintenant={maintenant} actions={actions} onFermer={onFermer} />
      )}
    </Fenetre>
  );
}

function Contenu({ rdv, titreId, maintenant, actions, onFermer }: Props & { rdv: RdvAgent; titreId: string }) {
  const [action, setAction] = useState<Action | null>(null);
  const motifs = motifsAnnulation.useListe();
  const retour = () => setAction(null);

  if (action === "deplacer") {
    return (
      <FormDeplacer
        titreId={titreId}
        duree={consultationDuRdv(rdv).duration}
        periode={periodeReservable(maintenant)}
        agentId={rdv.agentId}
        rdvId={rdv.id}
        onRetour={retour}
        onValider={(jour, heure) => actions.deplacer(rdv, jour, heure)}
      />
    );
  }
  if (action === "reaffecter") {
    return (
      <FormReaffecter
        titreId={titreId}
        agentActuel={rdv.agentId}
        onRetour={retour}
        onValider={(agentId) => actions.reaffecter(rdv, agentId)}
      />
    );
  }
  if (action === "annuler") {
    return (
      <FormAnnulation
        titreId={titreId}
        resume={<>Rendez-vous de <strong>{rdv.beneficiaire.nom}</strong> à {rdv.heure}. Le bénéficiaire sera prévenu.</>}
        motifs={motifs}
        onGarder={retour}
        onConfirmer={(motif) => actions.annuler(rdv, motif)}
      />
    );
  }
  return (
    <DetailRdvAgent
      rdv={rdv}
      titreId={titreId}
      passe={estPasse(rdv, maintenant)}
      onAction={setAction}
      onStatut={(statut) => actions.statut(rdv, statut)}
      onFermer={onFermer}
    />
  );
}
