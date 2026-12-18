"use client";

import { useState } from "react";
import ConfirmationProgrammation from "@/components/agenda/ConfirmationProgrammation";
import EtapePersonne, { type Personne } from "@/components/agenda/EtapePersonne";
import { coordonneesVides, type Coordonnees } from "@/components/formulaires/ChampsCoordonnees";
import EtapeConsultation from "@/components/rendez-vous/EtapeConsultation";
import EtapeCreneau from "@/components/rendez-vous/EtapeCreneau";
import EtapeRecapitulatif from "@/components/rendez-vous/EtapeRecapitulatif";
import IndicateurEtapes from "@/components/rendez-vous/IndicateurEtapes";
import LigneInfo from "@/components/ui/LigneInfo";
import { nomAgent } from "@/lib/agenda";
import { creneauxDeLAgent } from "@/lib/creneaux-agent";
import { aucuneInvitation, invitationValide } from "@/lib/invitation";
import { listeBeneficiaires } from "@/lib/beneficiaires";
import { periodeReservable, type Consultation, type Periode } from "@/lib/rendez-vous";

const etapes = ["Personne", "Consultation", "Créneau", "Confirmation"];

const personneVide: Personne = {
  mode: "suivi",
  beneficiaireId: "",
  coordonnees: coordonneesVides,
  invitation: aucuneInvitation,
  agentId: "moi",
};

/** Coordonnées affichées au récapitulatif, selon le type de personne. */
function coordonneesDe(personne: Personne): Coordonnees {
  if (personne.mode === "nouveau") return personne.coordonnees;
  const beneficiaire = listeBeneficiaires().find((beneficiaireDeLaListe) => beneficiaireDeLaListe.id === personne.beneficiaireId);
  return beneficiaire ? { nom: beneficiaire.nom, prenoms: beneficiaire.prenoms, email: beneficiaire.email, telephone: beneficiaire.telephone } : coordonneesVides;
}

/**
 * Programmation d'un rendez-vous par un agent (bénéficiaire déjà suivi ou nouveau).
 * Aucune réservation réelle tant que le back-end n'est pas branché.
 */
export default function ProgrammerRdv() {
  const [etape, setEtape] = useState(1);
  const [personne, setPersonne] = useState<Personne>(personneVide);
  const [consultation, setConsultation] = useState<Consultation | null>(null);
  const [periode, setPeriode] = useState<Periode | null>(null);
  const [jour, setJour] = useState<Date | null>(null);
  const [heure, setHeure] = useState<string | null>(null);
  const [confirme, setConfirme] = useState(false);
  const coordonnees = coordonneesDe(personne);

  function reinitialiser() {
    setEtape(1);
    setPersonne(personneVide);
    setConsultation(null);
    setJour(null);
    setHeure(null);
    setConfirme(false);
  }

  if (confirme && consultation && jour && heure) {
    return (
      <ConfirmationProgrammation
        coordonnees={coordonnees}
        consultation={consultation}
        jour={jour}
        heure={heure}
        agent={nomAgent(personne.agentId)}
        nouveau={personne.mode === "nouveau"}
        invitation={personne.mode === "nouveau"
          ? invitationValide(personne.invitation, coordonnees)
          : aucuneInvitation}
        onAutre={reinitialiser}
      />
    );
  }

  return (
    <div className="booking">
      <IndicateurEtapes etapes={etapes} actuelle={etape} label="Étapes de la programmation" />
      {etape === 1 && (
        <EtapePersonne
          personne={personne}
          onChange={(changements) => setPersonne((personnePrecedente) => ({ ...personnePrecedente, ...changements }))}
          onContinuer={() => setEtape(2)}
        />
      )}
      {etape === 2 && (
        <EtapeConsultation
          choix={consultation}
          onChoisir={(choix) => {
            setConsultation(choix);
            setJour(null);
            setHeure(null);
          }}
          onContinuer={() => {
            // Période calculée au moment du clic, à partir de la date du jour.
            if (!periode) setPeriode(periodeReservable(new Date()));
            setEtape(3);
          }}
        />
      )}
      {etape === 3 && consultation && periode && (
        <EtapeCreneau
          consultation={consultation}
          periode={periode}
          jour={jour}
          heure={heure}
          onJour={(choix) => {
            setJour(choix);
            setHeure(null);
          }}
          onHeure={setHeure}
          onRetour={() => setEtape(2)}
          onContinuer={() => setEtape(4)}
          creneaux={(date) => creneauxDeLAgent(personne.agentId, date, consultation.duration)}
        />
      )}
      {etape === 4 && consultation && jour && heure && (
        <EtapeRecapitulatif
          consultation={consultation}
          jour={jour}
          heure={heure}
          coordonnees={coordonnees}
          complements={
            <>
              <LigneInfo label="Bénéficiaire">
                <strong>
                  {personne.mode === "nouveau" ? "Nouveau · fiche créée à la confirmation" : "Déjà suivi"}
                </strong>
              </LigneInfo>
              <LigneInfo label="Agent">
                <strong>{nomAgent(personne.agentId)}</strong>
              </LigneInfo>
            </>
          }
          onModifier={() => setEtape(1)}
          onConfirmer={() => {
            // TODO : enregistrer via l'API : rendez-vous dans l'agenda, fiche créée pour un
            // nouveau bénéficiaire, invitation éventuelle, bénéficiaire notifié.
            setConfirme(true);
          }}
        />
      )}
    </div>
  );
}
