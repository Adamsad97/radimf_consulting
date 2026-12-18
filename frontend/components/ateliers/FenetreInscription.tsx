"use client";

import { useId } from "react";
import type { Coordonnees } from "@/components/formulaires/ChampsCoordonnees";
import FormInscription from "@/components/ateliers/FormInscription";
import Fenetre from "@/components/ui/Fenetre";
import { dejaSurLaListe, inscrire, nomParticipant, placesRestantes, quandSession, type SessionAtelier } from "@/lib/ateliers";
import { inscrireJournal } from "@/lib/journal";

let compteur = 0;

type Props = {
  session: SessionAtelier | null;
  /** Bénéficiaire connecté : identifiant et coordonnées de son compte (pré-remplies). */
  compte?: Coordonnees & { id: string };
  onFermer: () => void;
  /** Message de confirmation à afficher sur la page. */
  onInscrit: (message: string) => void;
};

/** Inscription d'un bénéficiaire (avec ou sans compte) à une session ; complète : liste d'attente. */
export default function FenetreInscription({ session, compte, onFermer, onInscrit }: Props) {
  const titreId = useId();
  return (
    <Fenetre ouvert={session !== null} onFermer={onFermer} titreId={titreId}>
      {session && (
        <>
          <h2 id={titreId}>{placesRestantes(session) > 0 ? "S'inscrire" : "Rejoindre la liste d'attente"} : {session.titre}</h2>
          <p className="atelier-meta">{quandSession(session)} · {session.lieu}</p>
          {placesRestantes(session) === 0 && <p>La session est complète : vous serez prévenu(e) si une place se libère.</p>}
          <FormInscription key={session.id} prefixe="atelier" initiales={compte} onAnnuler={onFermer}
            libelleEnvoyer={placesRestantes(session) > 0 ? "Confirmer l'inscription" : "Rejoindre la liste d'attente"}
            onInscrire={(inscription) => {
              if (dejaSurLaListe(session, inscription)) return "Cette personne est déjà inscrite à cette session.";
              const resultat = inscrire(session, { id: compte?.id ?? `p-en-ligne-${++compteur}`, ...inscription });
              inscrireJournal({ auteur: nomParticipant(inscription), role: "beneficiaire", type: "atelier",
                action: resultat === "inscrit" ? "Inscription à un atelier" : "Ajout en liste d'attente", objet: session.titre });
              // TODO : l'API envoie la confirmation par e-mail.
              onInscrit(resultat === "inscrit"
                ? `Inscription confirmée à « ${session.titre} ». Un e-mail de confirmation est envoyé à ${inscription.email}, puis un rappel la veille.`
                : `Vous êtes en liste d'attente pour « ${session.titre} ». Vous serez prévenu(e) par e-mail si une place se libère.`);
              return null;
            }} />
        </>
      )}
    </Fenetre>
  );
}
