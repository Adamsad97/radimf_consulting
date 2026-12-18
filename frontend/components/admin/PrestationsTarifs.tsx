"use client";

import { useState } from "react";
import CartePrestation from "@/components/admin/CartePrestation";
import FenetrePrestation from "@/components/admin/FenetrePrestation";
import FenetreConfirmation from "@/components/ui/FenetreConfirmation";
import Message from "@/components/ui/Message";
import Vide from "@/components/ui/Vide";
import { listePrestations, nouvelIdPrestation, type Prestation } from "@/lib/prestations";

/**
 * Prestations et tarifs : ajout, modification, retrait.
 * Aucune modification réelle tant que le back-end n'est pas branché.
 */
export default function PrestationsTarifs() {
  const [prestations, setPrestations] = useState<Prestation[]>(listePrestations);
  const [edition, setEdition] = useState<Prestation | "nouvelle" | null>(null);
  const [aRetirer, setARetirer] = useState<Prestation | null>(null);
  const [retour, setRetour] = useState<string | null>(null);

  return (
    <>
      {retour && <Message type="succes">{retour}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn" onClick={() => setEdition("nouvelle")}>
          + Ajouter une prestation
        </button>
      </div>

      {prestations.length > 0 ? (
        <ul className="demandes">
          {prestations.map((prestation) => (
            <CartePrestation key={prestation.id} prestation={prestation} onModifier={() => setEdition(prestation)} onRetirer={() => setARetirer(prestation)} />
          ))}
        </ul>
      ) : (
        <Vide>Aucune prestation.</Vide>
      )}

      <FenetrePrestation
        prestation={edition}
        onFermer={() => setEdition(null)}
        onEnregistrer={(valeurs) => {
          // TODO : enregistrer via l'API (journal d'activité) ; le site et la prise de rendez-vous suivent.
          if (edition === "nouvelle") {
            setPrestations((liste) => [...liste, { id: nouvelIdPrestation(), ...valeurs }]);
            setRetour(`« ${valeurs.titre} » a été ajoutée.`);
          } else if (edition) {
            setPrestations((liste) => liste.map((prestation) => (prestation.id === edition.id ? { ...prestation, ...valeurs } : prestation)));
            setRetour(`« ${valeurs.titre} » a été mise à jour.`);
          }
          setEdition(null);
        }}
      />

      <FenetreConfirmation
        ouvert={aRetirer !== null}
        titre="Retirer cette prestation ?"
        caseAConfirmer={aRetirer ? `Je confirme le retrait de la prestation « ${aRetirer.titre} »` : ""}
        libelleConfirmer="Retirer la prestation"
        danger
        onFermer={() => setARetirer(null)}
        onConfirmer={() => {
          if (aRetirer) {
            setPrestations((liste) => liste.filter((prestation) => prestation.id !== aRetirer.id));
            setRetour(`« ${aRetirer.titre} » a été retirée.`);
          }
          setARetirer(null);
        }}
      >
        {aRetirer && (
          <p>
            <strong>{aRetirer.titre}</strong> ne sera plus affichée sur le site
            {aRetirer.reservable ? " ni proposée à la réservation" : ""}. Les rendez-vous déjà pris sont conservés.
          </p>
        )}
      </FenetreConfirmation>
    </>
  );
}
