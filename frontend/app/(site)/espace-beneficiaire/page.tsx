import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import BandeauChiffres from "@/components/ui/BandeauChiffres";
import EnteteTableau from "@/components/ui/EnteteTableau";
import LigneListe from "@/components/ui/LigneListe";
import Message from "@/components/ui/Message";
import { dateDuJour } from "@/lib/tableau-de-bord";
import { donneesBeneficiaire } from "@/lib/tableau-de-bord-beneficiaire";

export const metadata: Metadata = {
  title: "Espace bénéficiaire",
};

export default function EspaceBeneficiairePage() {
  return (
    <Suspense fallback={<Message type="info">Chargement…</Message>}>
      <Contenu />
    </Suspense>
  );
}

/** Dépend de la date de visite : `await io()` avant `new Date()` (Next.js 16). */
async function Contenu() {
  await io();
  const maintenant = new Date();
  const donnees = donneesBeneficiaire(maintenant);

  return (
    <>
      {/* TODO : prénom du bénéficiaire connecté. */}
      <EnteteTableau titre="Bonjour Aminata" date={dateDuJour(maintenant)} />
      <BandeauChiffres chiffres={[
        { valeur: donnees.prochainCourt, libelle: "Prochain rendez-vous", href: "/espace-beneficiaire/rendez-vous", icone: "calendrier",
          evolution: { texte: donnees.prochainHeure } },
        { valeur: donnees.documentsAEnvoyer, libelle: "Documents à envoyer", href: "/espace-beneficiaire/deposer-une-piece", icone: "envoi",
        },
        { valeur: donnees.nonLus, libelle: "Messages non lus", href: "/espace-beneficiaire/messagerie", icone: "message",
        },
        { valeur: donnees.demarches.length, libelle: "Démarches en cours", href: "/espace-beneficiaire/mes-demarches", icone: "dossier",
        },
      ]} />
      <div className="colonnes-tableau">
        <LigneListe titre="À faire" ton="sable" lignes={donnees.aFaire} vide="Rien à faire pour le moment." />
        <div>
          <LigneListe titre="Mon prochain rendez-vous" ton="sombre" lignes={donnees.rendezVous} vide="Aucun rendez-vous prévu." />
          <LigneListe titre="Mes démarches" ton="creme" lignes={donnees.demarches} vide="Aucune démarche en cours." />
        </div>
      </div>
    </>
  );
}
