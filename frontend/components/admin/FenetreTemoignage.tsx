"use client";

import { useId, useState, type FormEvent } from "react";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import IconeTableau from "@/components/icones/IconeTableau";
import PhotoTemoin from "@/components/temoignages/PhotoTemoin";
import { useConfirmation } from "@/components/ui/useConfirmation";
import { erreurPhoto, PHOTO_ACCEPT, type Temoignage } from "@/lib/temoignages";

type Valeurs = Pick<Temoignage, "texte" | "signature" | "contexte" | "photo">;
type Props = { temoignage: Temoignage | "nouveau" | null; onFermer: () => void; onEnregistrer: (valeurs: Valeurs) => void };

/** Correction d'un témoignage (orthographe, nom affiché, photo facultative) ou ajout d'un témoignage reçu à l'agence. */
export default function FenetreTemoignage({ temoignage, onFermer, onEnregistrer }: Props) {
  const titreId = useId();
  return (
    <Fenetre ouvert={temoignage !== null} onFermer={onFermer} titreId={titreId}>
      {temoignage && <Formulaire key={temoignage === "nouveau" ? "nouveau" : temoignage.id} temoignage={temoignage === "nouveau" ? null : temoignage}
        titreId={titreId} onFermer={onFermer} onEnregistrer={onEnregistrer} />}
    </Fenetre>
  );
}

function Formulaire({ temoignage, titreId, onFermer, onEnregistrer }: Omit<Props, "temoignage"> & { temoignage: Temoignage | null; titreId: string }) {
  const ids = { texte: useId(), signature: useId(), contexte: useId(), accord: useId(), photo: useId(), accordPhoto: useId() };
  const [texte, setTexte] = useState(temoignage?.texte ?? "");
  const [signature, setSignature] = useState(temoignage?.signature ?? "");
  const [contexte, setContexte] = useState(temoignage?.contexte ?? "");
  const [accord, setAccord] = useState(false);
  const [photo, setPhoto] = useState(temoignage?.photo);
  const [accordPhoto, setAccordPhoto] = useState(false);
  const nouvellePhoto = photo !== undefined && photo !== temoignage?.photo;
  const [erreur, setErreur] = useState<string | null>(null);
  const confirmation = useConfirmation();

  function enregistrer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!texte.trim()) return setErreur("Écrivez le témoignage.");
    if (!temoignage && !accord) return setErreur("Le témoignage ne peut être ajouté qu'avec l'accord de la personne.");
    if (nouvellePhoto && !accordPhoto) return setErreur("La photo ne peut être publiée qu'avec l'accord de la personne.");
    onEnregistrer({ texte: texte.trim(), signature: signature.trim(), contexte: contexte.trim(), photo });
  }

  return (
    <>
      <form onSubmit={enregistrer} noValidate>
        <h2 id={titreId}>{temoignage ? "Corriger le témoignage" : "Ajouter un témoignage reçu à l'agence"}</h2>
        {temoignage && <p className="hint">Corrigez l&apos;orthographe sans changer le sens : le texte d&apos;origine reste consultable.</p>}
        <Champ id={ids.texte} label="Témoignage" requis>
          <textarea id={ids.texte} rows={4} maxLength={500} value={texte} onChange={(evenement) => { setTexte(evenement.target.value); setErreur(null); }} />
        </Champ>
        {temoignage && temoignage.texteOrigine !== texte && (
          <div className="annonce-apercu temoignage-origine">
            <p className="recherche-label">Texte d&apos;origine</p>
            <p className="envoi-corps">{temoignage.texteOrigine}</p>
            <button type="button" className="file-action" onClick={() => confirmation.demander({
              titre: "Rétablir le texte d'origine ?", libelleConfirmer: "Rétablir", danger: false,
              texte: "Les corrections du témoignage seront remplacées par le texte écrit par la personne (enregistrez ensuite).",
              caseAConfirmer: "Je confirme le retour au texte d'origine", action: () => setTexte(temoignage.texteOrigine),
            })}>Rétablir le texte d&apos;origine</button>
          </div>
        )}
        <Champ id={ids.signature} label="Nom affiché (facultatif)">
          <input id={ids.signature} maxLength={40} placeholder="Sans nom : « Un bénéficiaire »" value={signature} onChange={(evenement) => setSignature(evenement.target.value)} />
        </Champ>
        <Champ id={ids.contexte} label="Sur (facultatif)">
          <input id={ids.contexte} maxLength={80} placeholder="Ex. : Accompagnement administratif" value={contexte} onChange={(evenement) => setContexte(evenement.target.value)} />
        </Champ>
        <div className="field">
          <label htmlFor={ids.photo}>Photo (facultatif)</label>
          <div className="photo-choix">
            {/* Le cercle ouvre le choix du fichier (champ masqué mais accessible au clavier) */}
            <label htmlFor={ids.photo} className="photo-cercle" title={photo ? "Changer la photo" : "Choisir une photo"}>
              <PhotoTemoin temoignage={{ photo, signature }} />
              <span className="photo-cercle-badge" aria-hidden="true"><IconeTableau nom="appareil-photo" /></span>
              <span className="texte-masque">{photo ? "Changer la photo" : "Choisir une photo"}</span>
            </label>
            <input key={photo ?? "sans-photo"} id={ids.photo} type="file" accept={PHOTO_ACCEPT} className="texte-masque" onChange={(evenement) => {
              const fichier = evenement.target.files?.[0];
              if (!fichier) return;
              const probleme = erreurPhoto(fichier);
              setErreur(probleme);
              if (!probleme) { setPhoto(URL.createObjectURL(fichier)); setAccordPhoto(false); }
            }} />
            {photo && (
              <button type="button" className="file-action file-action-danger" onClick={() => confirmation.demander({
                titre: "Retirer la photo ?", libelleConfirmer: "Retirer",
                texte: "Le témoignage s'affichera avec l'initiale du nom (enregistrez ensuite).",
                caseAConfirmer: "Je confirme le retrait de la photo", action: () => setPhoto(undefined),
              })}>Retirer la photo</button>
            )}
          </div>
          <p className="hint">Cliquez sur le cercle pour choisir une photo : JPG, PNG ou WebP, 5 Mo maximum. Sans photo : l&apos;initiale du nom, ou une silhouette sans nom.</p>
        </div>
        {nouvellePhoto && (
          <div className="field-check">
            <input id={ids.accordPhoto} type="checkbox" checked={accordPhoto} onChange={(evenement) => { setAccordPhoto(evenement.target.checked); setErreur(null); }} />
            <label htmlFor={ids.accordPhoto}>La personne a donné son accord pour que sa photo soit publiée sur le site</label>
          </div>
        )}
        {!temoignage && (
          <div className="field-check">
            <input id={ids.accord} type="checkbox" checked={accord} onChange={(evenement) => { setAccord(evenement.target.checked); setErreur(null); }} />
            <label htmlFor={ids.accord}>La personne a donné son accord pour que ce témoignage soit publié sur le site</label>
          </div>
        )}
        {erreur && <Message type="erreur">{erreur}</Message>}
        <div className="booking-actions">
          <button type="button" className="btn btn-outline" onClick={onFermer}>Annuler</button>
          <button type="submit" className="btn">{temoignage ? "Enregistrer la correction" : "Ajouter"}</button>
        </div>
      </form>
      {confirmation.fenetre}
    </>
  );
}
