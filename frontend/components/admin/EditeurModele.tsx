"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import ChampModele from "@/components/admin/ChampModele";
import Message from "@/components/ui/Message";
import { useConfirmation } from "@/components/ui/useConfirmation";
import { formatDateLongue } from "@/lib/dates";
import { erreursTexte, modelesInitiaux } from "@/lib/modeles-messages";
import { enregistrerModele, useModelesMessages } from "@/lib/modeles-messages-memoire";
import LienRetour from "@/components/ui/LienRetour";

const RETOUR = "/espace-admin/parametrage/messages";

/** Un message automatique : objet et contenu de l'e-mail. */
export default function EditeurModele({ modeleId }: { modeleId: string }) {
  const router = useRouter();
  const modele = useModelesMessages().find((modeleDeLaListe) => modeleDeLaListe.id === modeleId);
  const [objet, setObjet] = useState(modele?.emailObjet ?? "");
  const [corps, setCorps] = useState(modele?.emailCorps ?? "");
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [retabli, setRetabli] = useState(false);
  const confirmation = useConfirmation();

  if (!modele) {
    return (
      <>
        <h2>Message introuvable</h2>
        <Link href={RETOUR} className="btn">
          Retour aux messages
        </Link>
      </>
    );
  }

  function enregistrer() {
    if (!modele) return;
    const trouvees = [
      ...erreursTexte("Objet de l'e-mail", objet, []),
      ...erreursTexte("Contenu de l'e-mail", corps, modele.obligatoires),
    ];
    setErreurs(trouvees);
    if (trouvees.length > 0) return;
    enregistrerModele({ ...modele, emailObjet: objet.trim(), emailCorps: corps.trim(), modifieLe: formatDateLongue.format(new Date()) });
    router.push(`${RETOUR}?${new URLSearchParams({ enregistre: modele.nom })}`);
  }

  function retablir() {
    const origine = modelesInitiaux.find((modeleDeLaListe) => modeleDeLaListe.id === modeleId);
    if (!origine) return;
    setObjet(origine.emailObjet);
    setCorps(origine.emailCorps);
    setErreurs([]);
    setRetabli(true);
  }

  const modifier = (setter: (valeur: string) => void) => (valeur: string) => {
    setter(valeur);
    setErreurs([]);
    setRetabli(false);
  };

  return (
    <>
      <LienRetour href={RETOUR}>Messages automatiques</LienRetour>
      <h2>{modele.nom}</h2>
      <p>
        <strong>Envoi :</strong> {modele.declencheur}
        {modele.obligatoires.length > 0 && (
          <> Informations indispensables : {modele.obligatoires.map((cleObligatoire) => `{${cleObligatoire}}`).join(", ")}.</>
        )}
      </p>
      <p className="hint">Cliquez sur une information pour l&apos;insérer à l&apos;endroit du curseur.</p>

      <ChampModele libelle="Objet" valeur={objet} onChange={modifier(setObjet)} variables={modele.variables} uneLigne />
      <ChampModele libelle="Contenu" valeur={corps} onChange={modifier(setCorps)} variables={modele.variables} />

      {erreurs.length > 0 && (
        <div role="alert" className="notice-erreur">
          {erreurs.map((erreur) => (
            <p key={erreur} className="form-error">
              {erreur}
            </p>
          ))}
        </div>
      )}
      {retabli && <Message type="info">Textes d&apos;origine rétablis : enregistrez pour les conserver.</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={() => confirmation.demander({ titre: "Rétablir le texte d'origine ?",
          libelleConfirmer: "Rétablir", texte: "Vos modifications de l'objet et du contenu de l'e-mail seront remplacées par le texte d'origine.",
          caseAConfirmer: "Je confirme le retour au texte d'origine", action: retablir })}>
          Rétablir le texte d&apos;origine
        </button>
        <button type="button" className="btn" onClick={enregistrer}>
          Enregistrer
        </button>
      </div>
      {confirmation.fenetre}
    </>
  );
}
