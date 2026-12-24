"use client";

import { useId, useState, type FormEvent } from "react";
import RechercheBeneficiaire from "@/components/beneficiaires/RechercheBeneficiaire";
import ChampsCoordonnees, { type Coordonnees } from "@/components/formulaires/ChampsCoordonnees";
import ChoixInvitation from "@/components/formulaires/ChoixInvitation";
import Champ from "@/components/ui/Champ";
import Message from "@/components/ui/Message";
import { aDesErreurs, erreursFormat } from "@/lib/validation";
import { agents, nomAgent } from "@/lib/agenda";
import type { Invitation } from "@/lib/invitation";
import IconeChevron from "@/components/icones/IconeChevron";

export type Personne = {
  /** « suivi » : déjà une fiche ou un dossier ; « nouveau » : première prise de contact. */
  mode: "suivi" | "nouveau";
  beneficiaireId: string;
  coordonnees: Coordonnees;
  /** Invitation facultative du nouveau bénéficiaire à créer son compte (par e-mail, ou aucune). */
  invitation: Invitation;
  agentId: string;
};

type Props = {
  personne: Personne;
  onChange: (changements: Partial<Personne>) => void;
  onContinuer: () => void;
};

/** Étape 1 (espace pro) : bénéficiaire déjà suivi ou nouveau bénéficiaire, et agent. */
export default function EtapePersonne({ personne, onChange, onContinuer }: Props) {
  const ids = { agent: useId() };
  const [erreur, setErreur] = useState<string | null>(null);
  const [erreursChamps, setErreursChamps] = useState<ReturnType<typeof erreursFormat>>();
  const { coordonnees } = personne;

  function continuer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const incomplet =
      personne.mode === "suivi"
        ? !personne.beneficiaireId
        : !coordonnees.nom.trim() || !coordonnees.prenoms.trim() || !coordonnees.telephone.trim();
    if (incomplet) {
      setErreur(
        personne.mode === "suivi"
          ? "Choisissez le bénéficiaire dans la liste, ou créez un nouveau bénéficiaire."
          : "Renseignez le nom, le prénom et le téléphone de la personne.",
      );
      return;
    }
    if (personne.mode === "nouveau") {
      const formats = erreursFormat(coordonnees);
      setErreursChamps(formats);
      if (aDesErreurs(formats)) return setErreur("Corrigez les champs signalés en rouge.");
    }
    onContinuer();
  }

  return (
    <form onSubmit={continuer} noValidate>
      <h2>Pour qui ?</h2>
      {personne.mode === "suivi" ? (
        <RechercheBeneficiaire
          selectionId={personne.beneficiaireId}
          onChoisir={(id) => {
            onChange({ beneficiaireId: id });
            setErreur(null);
          }}
          onNouveau={({ prenoms, nom }) => {
            // Le texte recherché pré-remplit le prénom et le nom, sans effacer une saisie déjà faite.
            onChange({
              mode: "nouveau",
              coordonnees: prenoms ? { ...coordonnees, prenoms, nom } : coordonnees,
            });
            setErreur(null);
          }}
        />
      ) : (
        <>
          <div className="nouveau-entete">
            <strong>Nouveau bénéficiaire</strong>
            <button
              type="button"
              className="retour bouton-lien"
              onClick={() => {
                onChange({ mode: "suivi" });
                setErreur(null);
              }}
            >
              <IconeChevron sens="gauche" className="icon icon-en-ligne" />
              Rechercher un bénéficiaire déjà suivi
            </button>
          </div>
          <ChampsCoordonnees
        erreurs={erreursChamps}
            prefixe="prog"
            valeurs={coordonnees}
            facultatifs={["email"]}
            onChange={(champ, valeur) => {
              onChange({ coordonnees: { ...coordonnees, [champ]: valeur } });
              setErreur(null);
            }}
          />
          <ChoixInvitation valeur={personne.invitation} coordonnees={coordonnees}
            onChange={(invitation) => onChange({ invitation })} />
        </>
      )}

      <Champ id={ids.agent} label="Agent" requis>
        <select id={ids.agent} value={personne.agentId} onChange={(evenement) => onChange({ agentId: evenement.target.value })}>
          {agents.map((agent) => (
            <option key={agent.id} value={agent.id}>
              {nomAgent(agent.id)}
            </option>
          ))}
        </select>
      </Champ>

      {erreur && <Message type="erreur">{erreur}</Message>}
      <div className="booking-actions">
        <button type="submit" className="btn">
          Continuer
        </button>
      </div>
    </form>
  );
}
