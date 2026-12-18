"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import CaseConfirmation from "@/components/ui/CaseConfirmation";
import ChoixMotif, { enOptions, motifRetenu } from "@/components/ui/ChoixMotif";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import { agentsAffectables } from "@/lib/affectations";
import { useAffectations } from "@/lib/affectations-memoire";
import { agendaDuCompte, estPasse, rdvsDeLAgent, transfererRdv } from "@/lib/agenda";
import { enregistrerCompte, nomCompte, type Compte } from "@/lib/comptes";
import { creneauLibre } from "@/lib/creneaux-agent";
import { formatDateLongue } from "@/lib/dates";
import { inscrireJournal } from "@/lib/journal";
import { consultationDuRdv } from "@/lib/rendez-vous";

import { nombre } from "@/lib/texte";
type TypeBlocage = "suspension" | "depart";

const motifs: Record<TypeBlocage, string[]> = {
  suspension: ["Arrêt maladie", "Congé", "Formation longue", "Vérification interne"],
  depart: ["Fin de contrat", "Démission", "Faute grave"],
};

type Props = {
  /** Agent à bloquer ; null = fenêtre fermée. */
  compte: Compte | null;
  onFermer: () => void;
  /** Suspension faite : message de confirmation (un départ ouvre la réaffectation de ses bénéficiaires). */
  onSuspendu: (message: string) => void;
};

/**
 * Blocage guidé d'un agent : l'accès est coupé tout de suite, et rien n'est réaffecté sans décision de l'administrateur.
 * - Suspension temporaire : les bénéficiaires restent rattachés ; un suppléant reprend ses dossiers et ses rendez-vous.
 * - Départ définitif : ses bénéficiaires et rendez-vous sont ensuite confiés à d'autres agents (page de réaffectation).
 */
export default function FenetreBlocage({ compte, onFermer, onSuspendu }: Props) {
  const titreId = useId();
  return (
    <Fenetre ouvert={compte !== null} onFermer={onFermer} titreId={titreId}>
      {compte && <Contenu key={compte.id} compte={compte} titreId={titreId} onFermer={onFermer} onSuspendu={onSuspendu} />}
    </Fenetre>
  );
}

function Contenu({ compte, titreId, onFermer, onSuspendu }: Omit<Props, "compte"> & { compte: Compte; titreId: string }) {
  const router = useRouter();
  const ids = { suspension: useId(), depart: useId(), suppleant: useId() };
  const [type, setType] = useState<TypeBlocage>("suspension");
  const [choix, setChoix] = useState({ motif: "", precision: "" });
  const suppleants = agentsAffectables().filter((agent) => agent.actif && agent.id !== compte.id);
  const [suppleantId, setSuppleantId] = useState(suppleants[0]?.id ?? "");
  const [erreur, setErreur] = useState<string | null>(null);
  const [confirme, setConfirme] = useState(false);
  const nom = nomCompte(compte);
  const beneficiaires = Object.values(useAffectations()).filter((agentId) => agentId === compte.id).length;
  // Fenêtre ouverte par un clic : l'heure du moment est connue (pas de pré-rendu).
  const aVenir = rdvsDeLAgent().filter((rdv) => rdv.agentId === agendaDuCompte(compte.id) && rdv.statut === "confirme" && !estPasse(rdv, new Date()));

  function changerType(nouveau: TypeBlocage) {
    setType(nouveau);
    setChoix({ motif: "", precision: "" });
    setErreur(null);
  }

  function bloquer() {
    const motif = motifRetenu(choix.motif, choix.precision);
    if (!motif) return setErreur(choix.motif ? "Précisez le motif." : "Choisissez le motif.");
    if (type === "suspension" && !suppleantId) return setErreur("Choisissez le suppléant.");

    if (type === "depart") {
      enregistrerCompte({ ...compte, actif: false, suspension: undefined });
      inscrireJournal({ auteur: "Vous", role: "admin", type: "compte", action: `Départ définitif (${motif}) : compte désactivé`, objet: nom });
      // Personne n'est laissé sans agent : ses bénéficiaires et rendez-vous sont confiés tout de suite.
      if (beneficiaires > 0 || aVenir.length > 0) return router.push(`/espace-admin/affectations/${compte.id}`);
      return onSuspendu(`Le compte de ${nom} est désactivé. Il ne suivait aucun bénéficiaire.`);
    }

    // Suspension : les rendez-vous à venir passent au suppléant, au même créneau quand il est libre.
    const agendaSuppleant = agendaDuCompte(suppleantId);
    const transferes = aVenir.filter((rdv) => creneauLibre(agendaSuppleant, rdv.date, rdv.heure, consultationDuRdv(rdv).duration));
    transferes.forEach((rdv) => transfererRdv(rdv.id, agendaSuppleant, rdv.date, rdv.heure));
    const nomSuppleant = nomCompte(suppleants.find((agent) => agent.id === suppleantId) ?? compte);
    enregistrerCompte({ ...compte, actif: false, suspension: { suppleantId, motif, depuis: formatDateLongue.format(new Date()) } });
    inscrireJournal({ auteur: "Vous", role: "admin", type: "compte", action: `Compte suspendu (${motif}), suppléance : ${nomSuppleant}`, objet: nom });
    const restants = aVenir.length - transferes.length;
    onSuspendu(
      `Le compte de ${nom} est suspendu. ${nomSuppleant} reprend ses dossiers` +
        (transferes.length ? ` et ${transferes.length} rendez-vous, au même créneau` : "") + "." +
        (restants ? ` ${restants} rendez-vous sont à replacer dans « Agendas des agents ».` : ""),
    );
  }

  return (
    <>
      <h2 id={titreId}>Bloquer le compte de {nom}</h2>
      <p>Son accès est coupé immédiatement. Rien n&apos;est réaffecté sans votre choix.</p>
      <fieldset className="choix-partage">
        <legend>Type de blocage</legend>
        <div className="field-check">
          <input id={ids.suspension} type="radio" name="type-blocage" checked={type === "suspension"} onChange={() => changerType("suspension")} />
          <label htmlFor={ids.suspension}>Suspension temporaire (absence, congé, vérification) : il retrouvera ses bénéficiaires</label>
        </div>
        <div className="field-check">
          <input id={ids.depart} type="radio" name="type-blocage" checked={type === "depart"} onChange={() => changerType("depart")} />
          <label htmlFor={ids.depart}>Départ définitif : ses bénéficiaires sont confiés à d&apos;autres agents</label>
        </div>
      </fieldset>

      <ChoixMotif options={enOptions(motifs[type])} motif={choix.motif} precision={choix.precision} exemple="Ex. : mission à l'extérieur"
        onChange={(changements) => { setChoix({ ...choix, ...changements }); setErreur(null); }} />

      {type === "suspension" ? (
        <>
          <Champ id={ids.suppleant} label="Suppléant" requis>
            <select id={ids.suppleant} value={suppleantId} onChange={(evenement) => setSuppleantId(evenement.target.value)}>
              {suppleants.map((agent) => <option key={agent.id} value={agent.id}>{nomCompte(agent)}</option>)}
            </select>
          </Champ>
          <p className="hint">
            Le suppléant reprend ses dossiers{beneficiaires > 0 && ` (${nombre(beneficiaires, "bénéficiaire suivi", "bénéficiaires suivis")})`}
            {aVenir.length > 0 && ` et ${nombre(aVenir.length, "rendez-vous", "rendez-vous")} à venir`}. Tout revient à {nom} à sa réactivation.
          </p>
        </>
      ) : (
        <p className="hint">
          Étape suivante : confier {nombre(beneficiaires, "bénéficiaire", "bénéficiaires")} et{" "}
          {nombre(aVenir.length, "rendez-vous", "rendez-vous")} à venir à d&apos;autres agents. Ses dossiers se transfèrent avec
          une note de transmission (« Dossiers »).
        </p>
      )}

      {erreur && <Message type="erreur">{erreur}</Message>}
      <CaseConfirmation coche={confirme} onChange={setConfirme}
        libelle={type === "suspension" ? `Je confirme la suspension du compte de ${nom}` : `Je confirme le départ définitif de ${nom} et la désactivation de son compte`} />
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onFermer}>Annuler</button>
        <button type="button" className="btn btn-danger" disabled={!confirme} onClick={bloquer}>
          {type === "suspension" ? "Suspendre le compte" : "Désactiver et réaffecter"}
        </button>
      </div>
    </>
  );
}
