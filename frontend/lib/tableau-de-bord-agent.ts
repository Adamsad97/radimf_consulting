/** Tableau de bord de l'agent : sa journée et ce qu'il doit traiter. TODO : calculées par l'API pour la personne connectée. */

import { estPasse, rdvsDeLAgent } from "@/lib/agenda";
import { minutesDe, versDateIso } from "@/lib/dates";
import { dossiersDeLAgent } from "@/lib/dossiers-agent";
import { conversationsAgent } from "@/lib/messagerie-agent";
import { consultationDuRdv } from "@/lib/rendez-vous";
import { jourCourt, parSemaine, semaineEnCours, totalNonLus, type Ligne } from "@/lib/tableau-de-bord";

/** Agent connecté : sa journée et ce qu'il doit traiter. */
export function donneesAgent(maintenant: Date) {
  const aujourdhui = versDateIso(maintenant);
  const rdvs = rdvsDeLAgent().filter((rdv) => rdv.agentId === "moi" && rdv.statut === "confirme");
  const prochains: Ligne[] = rdvs
    .filter((rdv) => !estPasse(rdv, maintenant))
    .sort((premierRdv, secondRdv) => premierRdv.date.localeCompare(secondRdv.date) || minutesDe(premierRdv.heure) - minutesDe(secondRdv.heure))
    .slice(0, 5)
    .map((rdv) => ({
      id: rdv.id,
      titre: rdv.beneficiaire.nom,
      detail: consultationDuRdv(rdv).title,
      horaire: { heure: rdv.heure, jour: jourCourt(rdv.date, aujourdhui) },
      // Ouvre la fiche du rendez-vous dans l'agenda, sur sa semaine.
      lien: { href: `/espace-pro/agendas?rdv=${rdv.id}`, libelle: "Fiche du rendez-vous" },
    }));
  const dossiers = dossiersDeLAgent().filter((dossier) => dossier.statut === "en-cours");
  const aTraiter: Ligne[] = [
    ...dossiers.flatMap((dossier) =>
      dossier.pieces
        .filter((piece) => piece.etat === "a-verifier")
        .map((piece) => ({
          id: `${dossier.reference}-${piece.id}`,
          titre: `Vérifier : ${piece.nom}`,
          detail: `${dossier.beneficiaireNom} · ${dossier.reference}${piece.canal === "agence" ? " · reçue à l'agence" : ""}`,
          etiquette: "À vérifier",
          lien: { href: `/espace-pro/dossiers/${dossier.reference}`, libelle: "Ouvrir" },
        })),
    ),
    ...dossiers.flatMap((dossier) =>
      dossier.suivis
        .filter((suivi) => !suivi.fait)
        .map((suivi) => ({
          id: `${dossier.reference}-${suivi.id}`,
          titre: suivi.action,
          detail: `${dossier.beneficiaireNom} · prévu le ${suivi.date}`,
          etiquette: "Relance",
          lien: { href: `/espace-pro/dossiers/${dossier.reference}`, libelle: "Ouvrir" },
        })),
    ),
  ];
  const { lundi, dimanche } = semaineEnCours(maintenant);
  const rdvSemaine = rdvs.filter((rdv) => rdv.date >= lundi && rdv.date <= dimanche).length;
  // TODO : historique fourni par l'API (7 semaines précédentes).
  const historique = [6, 8, 5, 7, 9, 6, 7];
  return {
    rdvAujourdhui: rdvs.filter((rdv) => rdv.date === aujourdhui).length,
    rdvSemaine,
    semaines: parSemaine(maintenant, historique, rdvSemaine),
    recuesAgence: dossiers.reduce((cumul, dossier) => cumul + dossier.pieces.filter((piece) => piece.etat === "a-verifier" && piece.canal === "agence").length, 0),
    prochains,
    aTraiter,
    nonLus: totalNonLus(conversationsAgent()),
    dossiersEnCours: dossiers.length,
  };
}
