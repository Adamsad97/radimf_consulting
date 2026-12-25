import type { Metadata } from "next";
import Link from "next/link";
import Bandeau from "@/components/ui/Bandeau";
import LigneInfo from "@/components/ui/LigneInfo";
import { mentionsLegales as m, ouACompleter } from "@/lib/mentions-legales";
import { fetchAgency } from "@/lib/fetch-agency";

export const metadata: Metadata = {
  title: "Mentions légales",
  description: "Mentions légales du site RADIMF — Services & Consulting.",
};

export default async function MentionsLegalesPage() {
  const agency = await fetchAgency();
  return (
    <>
      <Bandeau surtitre="Informations" titre="Mentions légales" />
      <div className="section">
        <div className="wrap texte-legal">
          <h2>Éditeur du site</h2>
          <LigneInfo label="Raison sociale"><strong>{ouACompleter(m.raisonSociale)}</strong></LigneInfo>
          <LigneInfo label="Forme juridique"><strong>{ouACompleter(m.formeJuridique)}</strong></LigneInfo>
          <LigneInfo label="SIRET"><strong>{ouACompleter(m.siret)}</strong></LigneInfo>
          <LigneInfo label="Siège social"><strong>{ouACompleter(m.adresseSiege || agency.postalAddress)}</strong></LigneInfo>
          <LigneInfo label="Téléphone"><strong>{agency.phoneNumber}</strong></LigneInfo>
          <LigneInfo label="E-mail"><strong>{agency.email}</strong></LigneInfo>
          <LigneInfo label="Directeur de la publication"><strong>{ouACompleter(m.directeurPublication)}</strong></LigneInfo>

          <h2>Hébergement</h2>
          <LigneInfo label="Hébergeur"><strong>{ouACompleter(m.hebergeur.nom)}</strong></LigneInfo>
          <LigneInfo label="Adresse"><strong>{ouACompleter(m.hebergeur.adresse)}</strong></LigneInfo>
          <LigneInfo label="Téléphone"><strong>{ouACompleter(m.hebergeur.telephone)}</strong></LigneInfo>

          <h2>Propriété intellectuelle</h2>
          <p>
            Les textes, le logo et la présentation de ce site appartiennent à {agency.name}. Toute reproduction sans
            autorisation est interdite.
          </p>

          <h2>Données personnelles</h2>
          <p>
            La manière dont {agency.name} recueille et protège vos informations est décrite dans la page{" "}
            <Link href="/confidentialite">Confidentialité</Link>.
          </p>
        </div>
      </div>
    </>
  );
}
