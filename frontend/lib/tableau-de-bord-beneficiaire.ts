/** Tableau de bord du bénéficiaire : prochain rendez-vous, ce qu'il doit faire, ses démarches. TODO : calculées par l'API pour la personne connectée. */

import { etapeActuelle, mesDossiers } from "@/lib/mes-dossiers";
import { estAVenir, jourDe, mesRendezVousFictifs } from "@/lib/mes-rendez-vous";
import { mesConversations } from "@/lib/messagerie";
import { consultationDuRdv, jourLong } from "@/lib/rendez-vous";
import { nombre } from "@/lib/texte";
import { totalNonLus, type Ligne, formatJourCourt } from "@/lib/tableau-de-bord";

/** Bénéficiaire connecté : son prochain rendez-vous, ce qu'il doit faire, ses démarches. */
export function donneesBeneficiaire(maintenant: Date) {
  const prochain = mesRendezVousFictifs
    .filter((rdv) => estAVenir(rdv, maintenant))
    .sort((premierRendezVous, secondRendezVous) => premierRendezVous.date.localeCompare(secondRendezVous.date))[0];
  const dossiers = mesDossiers().filter((dossier) => dossier.statut === "en-cours");
  const nonLus = totalNonLus(mesConversations());
  const aFaire: Ligne[] = [
    ...dossiers.flatMap((dossier) =>
      dossier.documents
        .filter((documentDemande) => documentDemande.etat === "a-envoyer")
        .map((documentDemande) => ({
          id: `${dossier.id}-${documentDemande.nom}`,
          titre: `Envoyer : ${documentDemande.nom}`,
          detail: `${dossier.titre} · en ligne ou à l'agence`,
          etiquette: "À envoyer",
          lien: { href: "/espace-beneficiaire/deposer-une-piece", libelle: "Déposer" },
        })),
    ),
    ...(nonLus > 0
      ? [{
          id: "messages",
          titre: nombre(nonLus, "nouveau message", "nouveaux messages"),
          detail: "De votre agent RADIMF",
          lien: { href: "/espace-beneficiaire/messagerie", libelle: "Lire" },
        }]
      : []),
  ];
  const demarches: Ligne[] = dossiers.map((dossier) => {
    const faites = dossier.etapes.filter((etape) => etape.etat === "faite").length;
    return {
      id: dossier.id,
      titre: dossier.titre,
      detail: `Étape en cours : ${etapeActuelle(dossier)} · suivi par ${dossier.referent}`,
      etiquette: `${faites}/${dossier.etapes.length} étapes`,
      progression: faites / dossier.etapes.length,
      lien: { href: `/espace-beneficiaire/mes-demarches/${dossier.id}`, libelle: "Suivre" },
    };
  });
  const consultation = prochain && consultationDuRdv(prochain);
  const rendezVous: Ligne[] = prochain && consultation
    ? [{
        id: prochain.id,
        titre: `${jourLong(jourDe(prochain))} à ${prochain.heure}`,
        detail: `${consultation.title} (${consultation.durationLabel})`,
        lien: { href: "/espace-beneficiaire/rendez-vous", libelle: "Voir ou modifier" },
      }]
    : [];
  return {
    /** « 3 déc. » pour le bandeau de chiffres. */
    prochainCourt: prochain ? formatJourCourt.format(jourDe(prochain)) : "—",
    prochainHeure: prochain ? `à ${prochain.heure}` : "aucun de prévu",
    documentsAEnvoyer: aFaire.filter((ligne) => ligne.etiquette === "À envoyer").length,
    nonLus,
    aFaire,
    rendezVous,
    demarches,
  };
}
