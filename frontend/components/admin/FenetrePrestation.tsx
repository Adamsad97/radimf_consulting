"use client";

import { useId, useState, type FormEvent } from "react";
import Champ from "@/components/ui/Champ";
import Interrupteur from "@/components/ui/Interrupteur";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import { dureesPossibles, libelleDuree, type Prestation } from "@/lib/prestations";

type Valeurs = Omit<Prestation, "id">;

type Props = {
  /** null : fenêtre fermée ; « nouvelle » : création ; sinon : prestation à modifier. */
  prestation: Prestation | "nouvelle" | null;
  onFermer: () => void;
  onEnregistrer: (valeurs: Valeurs) => void;
};

/** Création ou modification d'une prestation : intitulé, durée, prix, description, réservation en ligne. */
export default function FenetrePrestation({ prestation, onFermer, onEnregistrer }: Props) {
  const titreId = useId();
  return (
    <Fenetre ouvert={prestation !== null} onFermer={onFermer} titreId={titreId} className="modal modal-large">
      {prestation && (
        <Formulaire key={prestation === "nouvelle" ? "nouvelle" : prestation.id} titreId={titreId}
          prestation={prestation === "nouvelle" ? null : prestation} onFermer={onFermer} onEnregistrer={onEnregistrer} />
      )}
    </Fenetre>
  );
}

function Formulaire({
  titreId,
  prestation,
  onFermer,
  onEnregistrer,
}: Omit<Props, "prestation"> & { titreId: string; prestation: Prestation | null }) {
  const ids = { titre: useId(), duree: useId(), prix: useId(), description: useId() };
  const [titre, setTitre] = useState(prestation?.titre ?? "");
  const [duree, setDuree] = useState(prestation?.duree ?? 60);
  const [gratuit, setGratuit] = useState(prestation ? prestation.prix === null : false);
  const [prix, setPrix] = useState(prestation?.prix != null ? String(prestation.prix) : "");
  const [description, setDescription] = useState(prestation?.description ?? "");
  const [reservable, setReservable] = useState(prestation?.reservable ?? true);
  const [erreur, setErreur] = useState<string | null>(null);

  function enregistrer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const montant = Number(prix.replace(",", "."));
    if (!titre.trim()) return setErreur("Indiquez l'intitulé de la prestation.");
    if (!gratuit && (prix.trim() === "" || Number.isNaN(montant) || montant <= 0)) {
      return setErreur("Indiquez un prix supérieur à 0 €, ou cochez « Gratuit ».");
    }
    onEnregistrer({
      titre: titre.trim(),
      duree,
      prix: gratuit ? null : montant,
      description: description.trim(),
      reservable,
    });
  }

  return (
    <form onSubmit={enregistrer} noValidate>
      <h2 id={titreId}>{prestation ? "Modifier la prestation" : "Ajouter une prestation"}</h2>
      <Champ id={ids.titre} label="Intitulé" requis>
        <input id={ids.titre} value={titre} placeholder="Ex. : Accompagnement administratif"
          onChange={(evenement) => { setTitre(evenement.target.value); setErreur(null); }} />
      </Champ>
      <Champ id={ids.duree} label="Durée" requis>
        <select id={ids.duree} value={duree} onChange={(evenement) => setDuree(Number(evenement.target.value))}>
          {dureesPossibles.map((dureePossible) => (
            <option key={dureePossible} value={dureePossible}>
              {libelleDuree(dureePossible)}
            </option>
          ))}
        </select>
      </Champ>
      <Champ id={ids.prix} label="Prix (en euros)" requis={!gratuit}>
        <input id={ids.prix} inputMode="decimal" value={gratuit ? "" : prix} disabled={gratuit} placeholder="Ex. : 40"
          onChange={(evenement) => { setPrix(evenement.target.value); setErreur(null); }} />
      </Champ>
      <Interrupteur libelle="Gratuit" actif={gratuit} etats={{ actif: "Oui", inactif: "Non" }} onChange={(choix) => { setGratuit(choix); setErreur(null); }} />
      <Champ id={ids.description} label="Description (affichée sur le site)">
        <textarea id={ids.description} value={description} rows={3}
          placeholder="Ex. : Compréhension des courriers, aide à l'organisation des pièces…"
          onChange={(evenement) => setDescription(evenement.target.value)} />
      </Champ>
      <Interrupteur libelle="Réservable en ligne par le public" actif={reservable} etats={{ actif: "Oui", inactif: "Non" }} onChange={setReservable}
        detail="Désactivez pour une prestation sur devis ou en groupe (ex. : atelier) : elle sera seulement présentée sur la page Tarifs." />
      {erreur && <Message type="erreur">{erreur}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onFermer}>
          Annuler
        </button>
        <button type="submit" className="btn">
          {prestation ? "Enregistrer" : "Ajouter la prestation"}
        </button>
      </div>
    </form>
  );
}
