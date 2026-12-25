import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Paramétrage",
};

/** Réglages de la plateforme : une page par réglage. */
const settings = [
  { href: "/espace-admin/parametrage/agence", title: "Coordonnées de l'agence", text: "Nom, adresse, téléphone, e-mail" },
  { href: "/espace-admin/parametrage/tarifs", title: "Prestations et tarifs", text: "Intitulés, durées, prix, réservation en ligne" },
  { href: "/espace-admin/parametrage/horaires", title: "Horaires d'ouverture", text: "Jours et plages d'ouverture de l'agence" },
  { href: "/espace-admin/parametrage/fermetures", title: "Fermetures exceptionnelles", text: "Jours fériés et fermetures ponctuelles" },
  { href: "/espace-admin/parametrage/documents", title: "Documents acceptés", text: "Taille maximale et formats des fichiers" },
  { href: "/espace-admin/parametrage/delais", title: "Délais", text: "Réservation à l'avance, modification, relances, lien sécurisé" },
  { href: "/espace-admin/parametrage/conservation", title: "Conservation des données", text: "Durées de conservation (RGPD) des dossiers, comptes et journal" },
  { href: "/espace-admin/parametrage/messages", title: "Messages automatiques", text: "Textes des e-mails envoyés aux bénéficiaires" },
  { href: "/espace-admin/parametrage/etapes", title: "Étapes des dossiers", text: "Étapes prévues pour chaque type de dossier" },
  { href: "/espace-admin/parametrage/motifs", title: "Motifs de refus d'une pièce", text: "Liste proposée aux agents quand ils refusent un document" },
  { href: "/espace-admin/parametrage/motifs-blocage", title: "Motifs d'un créneau bloqué", text: "Liste proposée aux agents quand ils bloquent un créneau" },
  { href: "/espace-admin/parametrage/motifs-annulation", title: "Motifs d'annulation d'un rendez-vous", text: "Liste proposée quand un agent ou l'administrateur annule un rendez-vous" },
];

export default function SettingsPage() {
  return (
    <>
      <h2>Paramétrage</h2>
      <div className="cards cards-2">
        {settings.map(({ href, title, text }) => (
          <Link key={href} href={href} className="card card-link">
            <h3>{title}</h3>
            <p>{text}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
