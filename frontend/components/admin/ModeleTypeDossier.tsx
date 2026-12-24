"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import EditeurEtapes from "@/components/admin/EditeurEtapes";
import Champ from "@/components/ui/Champ";
import FenetreConfirmation from "@/components/ui/FenetreConfirmation";
import { erreursType, type TypeDossier } from "@/lib/types-dossier";
import { enregistrerType, nouvelIdType, retirerType, useTypesDossier } from "@/lib/types-dossier-memoire";
import LienRetour from "@/components/ui/LienRetour";

const RETOUR = "/espace-admin/parametrage/etapes";

/**
 * Un type de dossier : son nom et ses étapes prévues, dans l'ordre.
 * `typeId` absent : création d'un nouveau type.
 */
export default function ModeleTypeDossier({ typeId }: { typeId?: string }) {
  const router = useRouter();
  const nomId = useId();
  const types = useTypesDossier();
  const existant = types.find((typeDossier) => typeDossier.id === typeId);
  const [nom, setNom] = useState(existant?.nom ?? "");
  const [etapes, setEtapes] = useState(existant?.etapes ?? []);
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [retrait, setRetrait] = useState(false);

  if (typeId && !existant) {
    return (
      <>
        <h2>Type de dossier introuvable</h2>
        <p>Ce type de dossier n&apos;existe pas ou a été retiré.</p>
        <Link href={RETOUR} className="btn">
          Retour aux étapes des dossiers
        </Link>
      </>
    );
  }

  function enregistrer() {
    const autresNoms = types.filter((typeDossier) => typeDossier.id !== typeId).map((typeDossier) => typeDossier.nom);
    const trouvees = erreursType({ nom, etapes }, autresNoms);
    setErreurs(trouvees);
    if (trouvees.length > 0) return;
    const type: TypeDossier = {
      id: existant?.id ?? nouvelIdType(),
      nom: nom.trim(),
      etapes: etapes.map((etape) => ({ ...etape, titre: etape.titre.trim() })),
    };
    enregistrerType(type);
    router.push(`${RETOUR}?${new URLSearchParams({ [existant ? "enregistre" : "ajoute"]: type.nom })}`);
  }

  return (
    <>
      <LienRetour href={RETOUR}>Étapes des dossiers</LienRetour>
      <h2>{existant ? existant.nom : "Nouveau type de dossier"}</h2>
      <p>
        Les étapes s&apos;appliquent aux <strong>nouveaux dossiers</strong> de ce type : les dossiers déjà ouverts
        gardent leurs étapes. L&apos;agent valide les étapes une à une, dans cet ordre, sans pouvoir en ajouter.
      </p>

      <Champ id={nomId} label="Nom du type de dossier" requis>
        <input id={nomId} value={nom} placeholder="Ex. : Naturalisation" onChange={(evenement) => setNom(evenement.target.value)} />
      </Champ>

      <h3>Étapes, dans l&apos;ordre</h3>
      <EditeurEtapes etapes={etapes} onChange={(suivantes) => { setEtapes(suivantes); setErreurs([]); }} />

      {erreurs.length > 0 && (
        <div role="alert" className="notice-erreur">
          {erreurs.map((erreur) => (
            <p key={erreur} className="form-error">
              {erreur}
            </p>
          ))}
        </div>
      )}
      <div className="booking-actions">
        {existant && (
          <button type="button" className="btn btn-outline-danger" onClick={() => setRetrait(true)}>
            Retirer ce type de dossier
          </button>
        )}
        <button type="button" className="btn" onClick={enregistrer}>
          {existant ? "Enregistrer" : "Créer le type de dossier"}
        </button>
      </div>

      <FenetreConfirmation
        ouvert={retrait}
        titre="Retirer ce type de dossier ?"
        caseAConfirmer="Je confirme le retrait de ce type de dossier"
        libelleConfirmer="Retirer"
        danger
        onFermer={() => setRetrait(false)}
        onConfirmer={() => {
          if (!existant) return;
          retirerType(existant.id);
          router.push(`${RETOUR}?${new URLSearchParams({ retire: existant.nom })}`);
        }}
      >
        <p>
          Il ne sera plus proposé à l&apos;ouverture d&apos;un dossier. Les dossiers déjà ouverts de ce type sont
          conservés, avec leurs étapes.
        </p>
      </FenetreConfirmation>
    </>
  );
}
