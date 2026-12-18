import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import BandeauChiffres from "@/components/ui/BandeauChiffres";
import BlocTableau from "@/components/ui/BlocTableau";
import EnteteTableau from "@/components/ui/EnteteTableau";
import Histogramme from "@/components/ui/Histogramme";
import LigneListe from "@/components/ui/LigneListe";
import Message from "@/components/ui/Message";
import { dateDuJour } from "@/lib/tableau-de-bord";
import { donneesAgent } from "@/lib/tableau-de-bord-agent";

import { nombre } from "@/lib/texte";
export const metadata: Metadata = {
  title: "Espace professionnel",
};

export default function EspaceProPage() {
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
  const donnees = donneesAgent(maintenant);

  return (
    <>
      <EnteteTableau titre="Tableau de bord" date={dateDuJour(maintenant)} />
      <BandeauChiffres chiffres={[
        { valeur: donnees.rdvAujourdhui, libelle: "Rendez-vous aujourd'hui", href: "/espace-pro/agendas", icone: "calendrier",
          evolution: { texte: `${nombre(donnees.rdvSemaine, "rendez-vous", "rendez-vous")} cette semaine` } },
        { valeur: donnees.aTraiter.length, libelle: "À traiter", href: "/espace-pro/dossiers", icone: "liste",
          evolution: { texte: `dont ${nombre(donnees.recuesAgence, "pièce reçue", "pièces reçues")} à l'agence` } },
        { valeur: donnees.nonLus, libelle: "Messages non lus", href: "/espace-pro/messagerie", icone: "message",
        },
        { valeur: donnees.dossiersEnCours, libelle: "Dossiers en cours", href: "/espace-pro/dossiers", icone: "dossier",
        },
      ]} />

      <div className="colonnes-tableau">
        <BlocTableau titre="Mes rendez-vous par semaine" ton="sombre" avecMarge>
          <Histogramme description="Mes rendez-vous par semaine, sur les 8 dernières semaines" points={donnees.semaines} />
        </BlocTableau>
        <LigneListe titre="Prochains rendez-vous" ton="creme" lignes={donnees.prochains} vide="Aucun rendez-vous à venir." />
      </div>
      <div className="colonnes-tableau colonnes-tableau-seule">
        <LigneListe titre="À traiter" ton="sable" lignes={donnees.aTraiter} vide="Rien à traiter pour le moment." />
      </div>
    </>
  );
}
