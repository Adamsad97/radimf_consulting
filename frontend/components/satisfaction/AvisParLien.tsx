"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import FormAvis from "@/components/satisfaction/FormAvis";
import Message from "@/components/ui/Message";
import { depuisDateIso, formatDateLongue } from "@/lib/dates";
import { libellesObjet, questionnaireDuJeton } from "@/lib/satisfaction";

/** Questionnaire ouvert par le lien reçu par e-mail : aucune connexion nécessaire. */
export default function AvisParLien({ jeton }: { jeton: string }) {
  const questionnaire = questionnaireDuJeton(jeton);
  const [envoye, setEnvoye] = useState(false);
  const router = useRouter();

  if (envoye) return <Message type="succes">Merci pour votre avis ! Il nous aide à améliorer notre accompagnement.</Message>;
  if (!questionnaire) {
    return (
      <div className="booking">
        <h2>Lien indisponible</h2>
        <p>Ce lien n&apos;est pas valide, ou vous avez déjà répondu à ce questionnaire.</p>
        <Link href="/contact" className="btn">Contacter RADIMF</Link>
      </div>
    );
  }
  return (
    <div className="booking">
      <h2>{libellesObjet[questionnaire.objet]} : {questionnaire.libelle}</h2>
      <p className="hint">Le {formatDateLongue.format(depuisDateIso(questionnaire.date))}{questionnaire.agent && `, avec ${questionnaire.agent}`}</p>
      {/* Fermer sans répondre : retour à l'accueil ; le lien reste valable pour répondre plus tard. */}
      <FormAvis questionnaire={questionnaire} onEnvoye={() => setEnvoye(true)} onFermer={() => router.push("/")} />
    </div>
  );
}
