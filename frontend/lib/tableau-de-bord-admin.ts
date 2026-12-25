/** Tableau de bord de l'administrateur : activité de la plateforme, bénéficiaires, personnel, points d'attention. TODO : calculées par l'API pour la personne connectée. */

import { affectationsInitiales, agentsAffectables, compterParAgent, nomAgentAffecte, NON_AFFECTES } from "@/lib/affectations";
import { rdvsDeLAgent } from "@/lib/agenda";
import { etatCompte, type EtatCompte, libellesEtat, listeComptes, nomCompte } from "@/lib/comptes";
import { ajouterJours, depuisDateIso, versDateIso } from "@/lib/dates";
import { tousLesDossiers } from "@/lib/dossiers-agent";
import { listeEnvois } from "@/lib/envois";
import { lireJournal, publicDe } from "@/lib/journal";
import { jourLong } from "@/lib/rendez-vous";
import { initiales, nombre } from "@/lib/texte";
import { listeBeneficiaires } from "@/lib/beneficiaires";
import { enDatesDemo } from "@/lib/dates-demo";
import { parSemaine, evolution, semaineEnCours, type Alerte, type EntreeActivite } from "@/lib/tableau-de-bord";

/** Fermetures fictives, tant que le tableau de bord ne lit pas l'API. */
const fermetures = enDatesDemo([
  { id: "f-1", du: "2026-12-04", au: "2026-12-04", motif: "Formation de toute l'équipe" },
  { id: "f-2", du: "2026-12-25", au: "2026-12-25", motif: "Travaux dans les locaux" },
]);

/** Bénéficiaires : ceux qui ont un compte en ligne (inscrits), et ceux suivis sans compte (à l'agence). */
function beneficiairesInscrits() {
  const beneficiaires = listeBeneficiaires();
  const avecCompte = beneficiaires.filter((beneficiaire) => beneficiaire.aUnCompte).length;
  return {
    inscrits: avecCompte,
    // TODO : nombre réel de comptes bénéficiaires créés ou activés cette semaine, fourni par l'API.
    nouveauxCetteSemaine: 4,
    lignes: [
      { libelle: "Avec un compte en ligne", valeur: avecCompte },
      { libelle: "Suivis sans compte (à l'agence)", valeur: beneficiaires.length - avecCompte },
    ],
  };
}

/** Personnel : comptes agents et administrateurs, par état (jamais mélangés aux bénéficiaires). */
function personnelPlateforme() {
  const comptes = listeComptes();
  const agents = comptes.filter((compte) => compte.role === "agent");
  const compter = (etat: EtatCompte) => agents.filter((agent) => etatCompte(agent) === etat).length;
  const administrateurs = comptes.filter((compte) => compte.role === "admin" && compte.actif).length;
  return {
    actifs: compter("actif") + administrateurs,
    lignes: [
      { libelle: "Agents actifs", valeur: compter("actif") },
      { libelle: "Agents suspendus", valeur: compter("suspendu") },
      { libelle: "Agents désactivés", valeur: compter("desactive") },
      { libelle: "Administrateurs", valeur: administrateurs },
    ],
  };
}

/** Administrateur : l'activité de la plateforme et les points d'attention. */
export function donneesAdmin(maintenant: Date) {
  const aujourdhui = versDateIso(maintenant);
  const { lundi, dimanche } = semaineEnCours(maintenant);
  const agents = agentsAffectables();
  const nombres = compterParAgent(affectationsInitiales());
  const nonAffectes = nombres[NON_AFFECTES] ?? 0;

  const echecsEnvoi = listeEnvois().filter((envoi) => envoi.statut === "echec").length;
  const alertes: Alerte[] = [
    ...agents
      .filter((agent) => etatCompte(agent) === "desactive" && (nombres[agent.id] ?? 0) > 0)
      .map((agent) => ({
        id: `desactive-${agent.id}`,
        titre: `${nomCompte(agent)} suit encore ${nombre(nombres[agent.id], "bénéficiaire")}`,
        detail: "Compte désactivé · à confier à un agent actif",
        niveau: "urgent" as const,
        lien: { href: "/espace-admin/affectations", libelle: "Réaffecter" },
      })),
    ...agents
      .filter((agent) => etatCompte(agent) === "desactive")
      .map((agent) => ({
        agent,
        dossiersEnCours: tousLesDossiers().filter((dossier) => dossier.agentId === agent.id && dossier.statut === "en-cours").length,
      }))
      .filter(({ dossiersEnCours }) => dossiersEnCours > 0)
      .map(({ agent, dossiersEnCours }) => ({
        id: `dossiers-${agent.id}`,
        titre: `${nomCompte(agent)} suit encore ${nombre(dossiersEnCours, "dossier")} en cours`,
        detail: "Compte désactivé · dossier à réaffecter avec une note de transmission",
        niveau: "urgent" as const,
        lien: { href: `/espace-admin/dossiers?agent=${agent.id}`, libelle: "Réaffecter" },
      })),
    // Suspension : rien à réaffecter, mais l'administrateur garde un œil sur la suppléance.
    ...agents.flatMap((agent) => (agent.suspension && !agent.actif
      ? [{
          id: `suspendu-${agent.id}`,
          titre: `${nomCompte(agent)} : compte suspendu (${agent.suspension.motif.toLowerCase()})`,
          detail: `Depuis le ${agent.suspension.depuis} · suppléance assurée par ${nomAgentAffecte(agent.suspension.suppleantId)}`,
          niveau: "attention" as const,
          lien: { href: "/espace-admin/comptes", libelle: "Voir les comptes" },
        }]
      : [])),
    ...(echecsEnvoi > 0
      ? [{
          id: "envois-echec",
          titre: `${nombre(echecsEnvoi, "e-mail n'a", "e-mails n'ont")} pas pu être remis`,
          detail: "Adresse à corriger sur la fiche, ou message à renvoyer",
          niveau: "attention" as const,
          lien: { href: "/espace-admin/envois", libelle: "Voir les envois" },
        }]
      : []),
    ...(nonAffectes > 0
      ? [{
          id: "non-affectes",
          titre: `${nombre(nonAffectes, "bénéficiaire")} sans agent référent`,
          detail: "À confier à un agent",
          niveau: "attention" as const,
          lien: { href: `/espace-admin/affectations/${NON_AFFECTES}`, libelle: "Affecter" },
        }]
      : []),
    ...fermetures
      .filter((fermeture) => fermeture.au >= aujourdhui)
      .map((fermeture) => ({
        fermeture,
        rdvConcernes: rdvsDeLAgent().filter((rdv) => rdv.statut === "confirme" && fermeture.du <= rdv.date && rdv.date <= fermeture.au).length,
      }))
      .filter(({ rdvConcernes }) => rdvConcernes > 0)
      .map(({ fermeture, rdvConcernes }) => ({
        id: `fermeture-${fermeture.id}`,
        titre: `${nombre(rdvConcernes, "rendez-vous", "rendez-vous")} pendant une fermeture`,
        detail: fermeture.motif,
        niveau: "attention" as const,
        lien: { href: "/espace-admin/agendas", libelle: "Déplacer" },
      })),
  ];

  const hier = versDateIso(ajouterJours(maintenant, -1));
  const libelleJour = (dateIso: string) =>
    dateIso === aujourdhui ? "Aujourd'hui" : dateIso === hier ? "Hier" : jourLong(depuisDateIso(dateIso));
  // Tout le journal : le bloc l'affiche 5 par 5.
  // Activité du personnel uniquement : celle des bénéficiaires a son propre onglet dans le journal.
  const activite: EntreeActivite[] = lireJournal().filter((entree) => publicDe(entree) === "personnel").map(({ quand, ...entree }) => ({
    ...entree,
    quand,
    date: quand.slice(0, 10),
    jour: libelleJour(quand.slice(0, 10)),
    heure: `${Number(quand.slice(11, 13))} h ${quand.slice(14, 16)}`,
    initiales: initiales(entree.auteur),
  }));

  const rdvSemaine = rdvsDeLAgent().filter((rdv) => rdv.statut !== "annule" && rdv.date >= lundi && rdv.date <= dimanche).length;
  // TODO : historique et évolutions fournis par l'API.
  const historique = [11, 9, 13, 10, 12, 7, 5];
  return {
    aujourdhui,
    beneficiairesInscrits: beneficiairesInscrits(),
    personnel: personnelPlateforme(),
    nonAffectes,
    nonAffectesEvolution: evolution(nonAffectes, 10, "cette semaine"),
    rdvSemaine,
    rdvEvolution: evolution(rdvSemaine, historique[historique.length - 1]),
    semaines: parSemaine(maintenant, historique, rdvSemaine),
    parAgent: [
      ...agents.map((agent) => ({
        libelle: agent.actif ? nomCompte(agent) : `${nomCompte(agent)} (${libellesEtat[etatCompte(agent)].toLowerCase()})`,
        valeur: nombres[agent.id] ?? 0,
      })),
      { libelle: "Sans agent référent", valeur: nonAffectes },
    ],
    aVerifier: tousLesDossiers().reduce((cumul, dossier) => cumul + dossier.pieces.filter((piece) => piece.etat === "a-verifier").length, 0),
    // Les urgents d'abord (tri stable : l'ordre est gardé à niveau égal), pour qu'aucun ne passe en page 2.
    alertes: alertes.sort((premiere, seconde) => Number(seconde.niveau === "urgent") - Number(premiere.niveau === "urgent")),
    activite,
  };
}
