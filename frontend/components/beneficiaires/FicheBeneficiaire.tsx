"use client";

import Link from "next/link";
import { useState } from "react";
import DossiersBeneficiaire from "@/components/beneficiaires/DossiersBeneficiaire";
import FenetreCoordonnees from "@/components/beneficiaires/FenetreCoordonnees";
import HistoriqueAccompagnements from "@/components/beneficiaires/HistoriqueAccompagnements";
import LigneInfo from "@/components/ui/LigneInfo";
import Message from "@/components/ui/Message";
import { nomComplet, type Beneficiaire } from "@/lib/beneficiaires";
import type { DossierResume, EvenementHistorique } from "@/lib/fiche-beneficiaire";
import LienRetour from "@/components/ui/LienRetour";

type Props = {
  beneficiaire: Beneficiaire;
  dossiers: DossierResume[];
  historique: EvenementHistorique[];
};

/**
 * Fiche d'un bénéficiaire (espace agent).
 * Aucune modification réelle tant que le back-end n'est pas branché.
 */
export default function FicheBeneficiaire({ beneficiaire: initial, dossiers: dossiersInitiaux, historique }: Props) {
  const [beneficiaire, setBeneficiaire] = useState(initial);
  const [dossiers, setDossiers] = useState(dossiersInitiaux);
  const [edition, setEdition] = useState(false);
  const [invitation, setInvitation] = useState(false);
  const [retour, setRetour] = useState<string | null>(null);

  return (
    <>
      <LienRetour href="/espace-pro/beneficiaires">Bénéficiaires</LienRetour>
      <h2>{nomComplet(beneficiaire)}</h2>
      {retour && <Message type="succes">{retour}</Message>}

      <h3>Coordonnées</h3>
      <LigneInfo label="Téléphone">
        <strong>{beneficiaire.telephone}</strong>
      </LigneInfo>
      <LigneInfo label="E-mail">
        <strong>{beneficiaire.email || "Non renseigné"}</strong>
      </LigneInfo>
      {!beneficiaire.email && (
        <Message type="info">
          Sans e-mail : aucun message automatique (confirmations, rappels, relances), pas d&apos;invitation à créer un compte
          ni d&apos;inscription aux ateliers. Prévenez cette personne par téléphone.
        </Message>
      )}
      <LigneInfo label="Compte">
        <span className={beneficiaire.aUnCompte ? "pill" : "pill pill-neutre"}>
          {beneficiaire.aUnCompte ? "Compte créé" : invitation ? "Invitation envoyée" : "Pas de compte"}
        </span>
      </LigneInfo>
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={() => setEdition(true)}>
          Modifier les coordonnées
        </button>
        {!beneficiaire.aUnCompte && !invitation && beneficiaire.email && (
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => {
              // TODO : envoyer l'invitation par e-mail via l'API.
              setInvitation(true);
              setRetour("L'invitation à créer un compte a été envoyée.");
            }}
          >
            Inviter à créer son compte
          </button>
        )}
        <Link href="/espace-pro/agendas/programmer" className="btn">
          Programmer un rendez-vous
        </Link>
      </div>

      <h3 className="section-titre">Dossiers</h3>
      <DossiersBeneficiaire
        dossiers={dossiers}
        onAssocier={(dossier, nouveau) => {
          // TODO : enregistrer l'association (ou la création du dossier) via l'API.
          setDossiers((liste) => [...liste, dossier]);
          setRetour(
            nouveau
              ? `Nouveau dossier ${dossier.reference} ouvert : ${dossier.titre}.`
              : `Bénéficiaire associé au dossier ${dossier.reference}.`,
          );
        }}
      />

      <h3 className="section-titre">Historique des accompagnements</h3>
      <HistoriqueAccompagnements evenements={historique} />

      <FenetreCoordonnees
        ouvert={edition}
        coordonnees={beneficiaire}
        onFermer={() => setEdition(false)}
        onEnregistrer={(coordonnees) => {
          // TODO : enregistrer les coordonnées via l'API (journal d'activité).
          setBeneficiaire((beneficiairePrecedent) => ({ ...beneficiairePrecedent, ...coordonnees }));
          setEdition(false);
          setRetour("Les coordonnées ont été mises à jour.");
        }}
      />
    </>
  );
}
