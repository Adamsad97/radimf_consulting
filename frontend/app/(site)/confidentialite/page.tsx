import type { Metadata } from "next";
import Bandeau from "@/components/ui/Bandeau";
import { mentionsLegales as m, ouACompleter } from "@/lib/mentions-legales";
import { fetchAgency } from "@/lib/fetch-agency";

export const metadata: Metadata = {
  title: "Confidentialité",
  description: "Comment RADIMF protège les informations que vous lui confiez : elles servent uniquement à vous accompagner.",
};

/**
 * Politique de confidentialité, décrite d'après ce que fait réellement la plateforme.
 * TODO : à faire relire et valider avant la mise en ligne.
 */
export default async function ConfidentialitePage() {
  const agency = await fetchAgency();
  return (
    <>
      <Bandeau surtitre="Vos données" titre="Confidentialité">
        Les informations que vous nous confiez servent uniquement à vous accompagner.
      </Bandeau>
      <div className="section">
        <div className="wrap texte-legal">
          <h2>Responsable du traitement</h2>
          <p>
            {ouACompleter(m.raisonSociale)} ({agency.name}), {ouACompleter(m.adresseSiege || agency.postalAddress)}. Contact :{" "}
            {agency.email}.
          </p>

          <h2>Les informations recueillies</h2>
          <ul>
            <li>Votre identité et vos coordonnées (nom, prénoms, téléphone, e-mail).</li>
            <li>Vos rendez-vous et l&apos;historique de votre accompagnement.</li>
            <li>Les documents que vous transmettez, en ligne ou à l&apos;agence, pour vos démarches.</li>
            <li>Les messages échangés avec votre agent.</li>
          </ul>

          <h2>Pourquoi nous les utilisons</h2>
          <p>
            Pour organiser vos rendez-vous, suivre vos démarches, vérifier vos documents et vous tenir informé
            par e-mail. Elles ne sont ni vendues ni utilisées à des fins commerciales.
          </p>

          <h2>Qui y a accès</h2>
          <p>
            Seul l&apos;agent qui suit votre dossier y a accès. Si un autre agent le reprend (absence, réorganisation),
            vous en êtes informé. Un agent peut aussi demander l&apos;avis d&apos;un collègue sur votre dossier : ce
            collègue le consulte sans pouvoir le modifier. Chaque consultation et chaque action sont enregistrées.
          </p>

          <h2>Combien de temps nous les gardons</h2>
          <p>{ouACompleter(m.dureeConservation)}</p>

          <h2>Vos droits</h2>
          <p>
            Vous pouvez demander à consulter, corriger ou supprimer vos informations, ou vous opposer à leur
            utilisation, en écrivant à {agency.email} ou en le demandant à l&apos;agence. Vous pouvez aussi adresser une
            réclamation à la CNIL (cnil.fr).
          </p>

          <h2>Cookies</h2>
          <p>
            Le site n&apos;utilise qu&apos;un cookie nécessaire à la connexion à votre espace. Il n&apos;y a pas de
            cookie publicitaire ni de mesure d&apos;audience.
          </p>
        </div>
      </div>
    </>
  );
}
