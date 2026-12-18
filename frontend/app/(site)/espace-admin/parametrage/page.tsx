import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Paramétrage",
};

/** Réglages de la plateforme : une page par réglage. */
const reglages = [
  { href: "/espace-admin/parametrage/agence", titre: "Coordonnées de l'agence", texte: "Nom, adresse, téléphone, e-mail" },
  { href: "/espace-admin/parametrage/tarifs", titre: "Prestations et tarifs", texte: "Intitulés, durées, prix, réservation en ligne" },
  { href: "/espace-admin/parametrage/horaires", titre: "Horaires d'ouverture", texte: "Jours et plages d'ouverture de l'agence" },
  { href: "/espace-admin/parametrage/fermetures", titre: "Fermetures exceptionnelles", texte: "Jours fériés et fermetures ponctuelles" },
  { href: "/espace-admin/parametrage/documents", titre: "Documents acceptés", texte: "Taille maximale et formats des fichiers" },
  { href: "/espace-admin/parametrage/delais", titre: "Délais", texte: "Réservation à l'avance, modification, relances, lien sécurisé" },
  { href: "/espace-admin/parametrage/conservation", titre: "Conservation des données", texte: "Durées de conservation (RGPD) des dossiers, comptes et journal" },
  { href: "/espace-admin/parametrage/messages", titre: "Messages automatiques", texte: "Textes des e-mails envoyés aux bénéficiaires" },
  { href: "/espace-admin/parametrage/etapes", titre: "Étapes des dossiers", texte: "Étapes prévues pour chaque type de dossier" },
  { href: "/espace-admin/parametrage/motifs", titre: "Motifs de refus d'une pièce", texte: "Liste proposée aux agents quand ils refusent un document" },
  { href: "/espace-admin/parametrage/motifs-blocage", titre: "Motifs d'un créneau bloqué", texte: "Liste proposée aux agents quand ils bloquent un créneau" },
  { href: "/espace-admin/parametrage/motifs-annulation", titre: "Motifs d'annulation d'un rendez-vous", texte: "Liste proposée quand un agent ou l'administrateur annule un rendez-vous" },
];

export default function ParametragePage() {
  return (
    <>
      <h2>Paramétrage</h2>
      <div className="cards cards-2">
        {reglages.map((reglage) =>
          reglage.href ? (
            <Link key={reglage.titre} href={reglage.href} className="card card-link">
              <h3>{reglage.titre}</h3>
              <p>{reglage.texte}</p>
            </Link>
          ) : (
            <div key={reglage.titre} className="card reglage-a-venir">
              <h3>
                {reglage.titre} <span className="pill pill-neutre pill-apres">À venir</span>
              </h3>
              <p>{reglage.texte}</p>
            </div>
          ),
        )}
      </div>
    </>
  );
}
