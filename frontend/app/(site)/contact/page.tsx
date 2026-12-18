import type { Metadata } from "next";
import ContactForm from "@/components/contact/ContactForm";
import { site } from "@/lib/site";
import Bandeau from "@/components/ui/Bandeau";

export const metadata: Metadata = {
  title: "Contact et rendez-vous",
  description: "Contactez RADIMF par téléphone, par e-mail ou par le formulaire, où que vous soyez en France : présentez votre besoin pour organiser un premier échange.",
};

export default function ContactPage() {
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
              {site.adresse && <p>{site.adresse}</p>}
              <p>{site.location}</p>
              <p>{site.phone}</p>
              <p>{site.email}</p>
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
