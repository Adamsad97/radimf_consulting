import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import BarresHorizontales from "@/components/admin/BarresHorizontales";
import BandeauChiffres from "@/components/ui/BandeauChiffres";
import BlocTableau from "@/components/ui/BlocTableau";
import EnteteTableau from "@/components/ui/EnteteTableau";
import FilActivite from "@/components/ui/FilActivite";
import Histogramme from "@/components/ui/Histogramme";
import Message from "@/components/ui/Message";
import PointsAttention from "@/components/ui/PointsAttention";
import { NON_AFFECTES } from "@/lib/affectations";
import { dateDuJour } from "@/lib/tableau-de-bord";
import { donneesAdmin } from "@/lib/tableau-de-bord-admin";

export const metadata: Metadata = {
  title: "Espace administrateur",
};

export default function EspaceAdminPage() {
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
  const donnees = donneesAdmin(maintenant);

  return (
    <>
      <EnteteTableau titre="Tableau de bord" date={dateDuJour(maintenant)} />
      <BandeauChiffres chiffres={[
        { valeur: donnees.beneficiairesInscrits.inscrits, libelle: "Bénéficiaires inscrits", href: "/espace-admin/affectations", icone: "personnes",
          evolution: { texte: `+${donnees.beneficiairesInscrits.nouveauxCetteSemaine} cette semaine`, sens: "hausse" } },
        { valeur: donnees.nonAffectes, libelle: "Sans agent référent", href: `/espace-admin/affectations/${NON_AFFECTES}`, icone: "personne-ajout",
          evolution: donnees.nonAffectesEvolution },
        { valeur: donnees.rdvSemaine, libelle: "Rendez-vous cette semaine", href: "/espace-admin/agendas", icone: "calendrier",
          evolution: donnees.rdvEvolution },
        { valeur: donnees.aVerifier, libelle: "Pièces à vérifier", href: "/espace-admin/statistiques", icone: "document-controle",
        },
      ]} />

      <div className="colonnes-tableau">
        <BlocTableau titre="Rendez-vous par semaine" ton="sombre" avecMarge
          lien={{ href: "/espace-admin/statistiques", libelle: "Statistiques" }}>
          <Histogramme description="Rendez-vous par semaine, sur les 8 dernières semaines" points={donnees.semaines} />
        </BlocTableau>
        <BlocTableau titre="Bénéficiaires inscrits" ton="creme" avecMarge compteur={donnees.beneficiairesInscrits.inscrits}
          precision="Avec un compte en ligne"
          lien={{ href: "/espace-admin/affectations", libelle: "Affectations" }}>
          <BarresHorizontales description="Bénéficiaires, avec ou sans compte en ligne" lignes={donnees.beneficiairesInscrits.lignes} />
        </BlocTableau>
        <BlocTableau titre="Personnel" ton="sable" avecMarge compteur={donnees.personnel.actifs} precision="Comptes actifs : agents et administrateurs"
          lien={{ href: "/espace-admin/comptes", libelle: "Comptes" }}>
          <BarresHorizontales description="Comptes du personnel, par état" lignes={donnees.personnel.lignes} />
        </BlocTableau>
        <BlocTableau titre="Bénéficiaires par agent" ton="vert" avecMarge lien={{ href: "/espace-admin/affectations", libelle: "Affectations" }}>
          <BarresHorizontales description="Nombre de bénéficiaires suivis par chaque agent" lignes={donnees.parAgent}
            pagination={{ parPage: 5, libelle: "agents" }} />
        </BlocTableau>
        <PointsAttention alertes={donnees.alertes} />
        <FilActivite entrees={donnees.activite} aujourdhui={donnees.aujourdhui} />
      </div>
    </>
  );
}
