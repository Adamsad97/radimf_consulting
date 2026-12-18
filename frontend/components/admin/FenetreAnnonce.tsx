"use client";

import { useId, useState, type FormEvent } from "react";
import BandeauAnnonce from "@/components/annonces/BandeauAnnonce";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import { erreursAnnonce, libellesNiveau, libellesPublic, type Annonce, type NiveauAnnonce, type PublicAnnonce } from "@/lib/annonces";

type Props = {
  /** null : fermée ; « nouvelle » : création ; sinon : annonce à modifier. */
  annonce: Annonce | "nouvelle" | null;
  aujourdhui: string;
  onFermer: () => void;
  onEnregistrer: (annonce: Omit<Annonce, "id">) => void;
};

/** Création ou modification d'une annonce, avec l'aperçu du bandeau tel qu'il s'affichera. */
export default function FenetreAnnonce({ annonce, aujourdhui, onFermer, onEnregistrer }: Props) {
  const titreId = useId();
  return (
    <Fenetre ouvert={annonce !== null} onFermer={onFermer} titreId={titreId} className="modal modal-large">
      {annonce && (
        <Formulaire key={annonce === "nouvelle" ? "nouvelle" : annonce.id} titreId={titreId}
          annonce={annonce === "nouvelle" ? null : annonce} aujourdhui={aujourdhui} onFermer={onFermer} onEnregistrer={onEnregistrer} />
      )}
    </Fenetre>
  );
}

function Formulaire({ titreId, annonce, aujourdhui, onFermer, onEnregistrer }: Omit<Props, "annonce"> & { titreId: string; annonce: Annonce | null }) {
  const ids = { texte: useId(), niveau: useId(), public: useId(), du: useId(), au: useId(), lienTexte: useId(), lienAdresse: useId() };
  const [valeurs, setValeurs] = useState({
    texte: annonce?.texte ?? "",
    niveau: annonce?.niveau ?? ("info" as NiveauAnnonce),
    public: annonce?.public ?? ("tous" as PublicAnnonce),
    du: annonce?.du ?? aujourdhui,
    au: annonce?.au ?? "",
    lienTexte: annonce?.lien?.libelle ?? "",
    lienAdresse: annonce?.lien?.href ?? "",
  });
  const [erreur, setErreur] = useState<string | null>(null);
  const modifier = (changements: Partial<typeof valeurs>) => { setValeurs({ ...valeurs, ...changements }); setErreur(null); };
  const lien = valeurs.lienTexte.trim() || valeurs.lienAdresse.trim() ? { libelle: valeurs.lienTexte.trim(), href: valeurs.lienAdresse.trim() } : undefined;
  const resultat = { texte: valeurs.texte.trim(), niveau: valeurs.niveau, public: valeurs.public, du: valeurs.du, au: valeurs.au, lien };

  function enregistrer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const probleme = erreursAnnonce(resultat);
    if (probleme) return setErreur(probleme);
    onEnregistrer(resultat);
  }

  return (
    <form onSubmit={enregistrer} noValidate>
      <h2 id={titreId}>{annonce ? "Modifier l'annonce" : "Nouvelle annonce"}</h2>
      <Champ id={ids.texte} label="Texte de l'annonce" requis>
        <textarea id={ids.texte} rows={3} maxLength={200} value={valeurs.texte} placeholder="Ex. : l'agence sera fermée le 24 décembre après-midi."
          onChange={(evenement) => modifier({ texte: evenement.target.value })} />
      </Champ>
      <div className="form-ligne">
        <Champ id={ids.niveau} label="Niveau">
          <select id={ids.niveau} value={valeurs.niveau} onChange={(evenement) => modifier({ niveau: evenement.target.value as NiveauAnnonce })}>
            {(Object.keys(libellesNiveau) as NiveauAnnonce[]).map((niveau) => <option key={niveau} value={niveau}>{libellesNiveau[niveau]}</option>)}
          </select>
        </Champ>
        <Champ id={ids.public} label="Afficher pour">
          <select id={ids.public} value={valeurs.public} onChange={(evenement) => modifier({ public: evenement.target.value as PublicAnnonce })}>
            {(Object.keys(libellesPublic) as PublicAnnonce[]).map((publicPossible) => <option key={publicPossible} value={publicPossible}>{libellesPublic[publicPossible]}</option>)}
          </select>
        </Champ>
        <Champ id={ids.du} label="Du" requis>
          <input id={ids.du} type="date" value={valeurs.du} onChange={(evenement) => modifier({ du: evenement.target.value })} />
        </Champ>
        <Champ id={ids.au} label="Au" requis>
          <input id={ids.au} type="date" min={valeurs.du || undefined} value={valeurs.au} onChange={(evenement) => modifier({ au: evenement.target.value })} />
        </Champ>
      </div>
      <div className="form-ligne">
        <Champ id={ids.lienTexte} label="Lien (facultatif) : texte">
          <input id={ids.lienTexte} maxLength={40} placeholder="Ex. : Voir les ateliers" value={valeurs.lienTexte}
            onChange={(evenement) => modifier({ lienTexte: evenement.target.value })} />
        </Champ>
        <Champ id={ids.lienAdresse} label="Adresse de la page">
          <input id={ids.lienAdresse} placeholder="/ateliers" value={valeurs.lienAdresse} onChange={(evenement) => modifier({ lienAdresse: evenement.target.value })} />
        </Champ>
      </div>

      {resultat.texte && (
        <div className="annonce-apercu">
          <p className="recherche-label">Aperçu</p>
          <BandeauAnnonce annonce={resultat} />
        </div>
      )}
      {erreur && <Message type="erreur">{erreur}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onFermer}>Annuler</button>
        <button type="submit" className="btn">{annonce ? "Enregistrer" : "Publier l'annonce"}</button>
      </div>
    </form>
  );
}
