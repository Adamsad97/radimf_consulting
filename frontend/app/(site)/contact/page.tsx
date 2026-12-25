import type { Metadata } from "next";
import ContactForm from "@/components/contact/ContactForm";
import { fetchAgency } from "@/lib/fetch-agency";
import Bandeau from "@/components/ui/Bandeau";

export const metadata: Metadata = {
  title: "Contact et rendez-vous",
  description: "Contactez RADIMF par téléphone, par e-mail ou par le formulaire, où que vous soyez en France : présentez votre besoin pour organiser un premier échange.",
};

export default async function ContactPage() {
  const agency = await fetchAgency();
  return (
    <>
      <Bandeau surtitre="Échangeons" titre="Contact et rendez-vous">
        Présentez votre besoin pour organiser un premier échange.
      </Bandeau>

      <div className="section">
        <div className="wrap">
          <div className="cards cards-2">
            <div>
              <h2>Parlons de votre projet</h2>
              <p>
                <strong>RADIMF Services & Consulting</strong>
              </p>
              {agency.postalAddress && <p>{agency.postalAddress}</p>}
              <p>{agency.serviceArea}</p>
              <p>{agency.phoneNumber}</p>
              <p>{agency.email}</p>
              <p className="note">
                Ne transmettez pas de documents sensibles par ce formulaire.
              </p>
            </div>
            <ContactForm />
          </div>
        </div>
      </div>
    </>
  );
}
