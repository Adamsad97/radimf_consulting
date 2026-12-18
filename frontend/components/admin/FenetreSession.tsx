"use client";

import { useId, useState, type FormEvent } from "react";
import Champ from "@/components/ui/Champ";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import { erreursSession, type SessionAtelier } from "@/lib/ateliers";
import { nomCompte } from "@/lib/comptes";
import { useComptes } from "@/lib/comptes-memoire";

type ValeursSession = Omit<SessionAtelier, "id" | "participants">;
type Props = {
  /** null : fermée ; « nouvelle » : création ; sinon : session à modifier. */
  session: SessionAtelier | "nouvelle" | null;
  aujourdhui: string;
  onFermer: () => void;
  onEnregistrer: (valeurs: ValeursSession) => void;
};

/** Création ou modification d'une session d'atelier. */
export default function FenetreSession({ session, ...autres }: Props) {
  const titreId = useId();
  return (
    <Fenetre ouvert={session !== null} onFermer={autres.onFermer} titreId={titreId} className="modal modal-large">
      {session && <Formulaire key={session === "nouvelle" ? "nouvelle" : session.id} titreId={titreId} session={session === "nouvelle" ? null : session} {...autres} />}
    </Fenetre>
  );
}

function Formulaire({ titreId, session, aujourdhui, onFermer, onEnregistrer }: Omit<Props, "session"> & { titreId: string; session: SessionAtelier | null }) {
  const ids = { titre: useId(), description: useId(), date: useId(), debut: useId(), fin: useId(), lieu: useId(), animateur: useId(), places: useId() };
  const animateurs = useComptes().filter((compte) => compte.role === "agent" && compte.actif).map(nomCompte);
  const [valeurs, setValeurs] = useState<ValeursSession>({
    titre: session?.titre ?? "", description: session?.description ?? "", date: session?.date ?? aujourdhui,
    debut: session?.debut ?? "14:00", fin: session?.fin ?? "16:00", lieu: session?.lieu ?? "Agence RADIMF, Poitiers",
    animateur: session?.animateur ?? animateurs[0], places: session?.places ?? 8,
  });
  const [erreur, setErreur] = useState<string | null>(null);
  const modifier = (changements: Partial<ValeursSession>) => { setValeurs({ ...valeurs, ...changements }); setErreur(null); };
  const champ = (cle: "titre" | "lieu" | "date" | "debut" | "fin") => ({ id: ids[cle], value: valeurs[cle], onChange: (evenement: { target: { value: string } }) => modifier({ [cle]: evenement.target.value }) });

  function enregistrer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const resultat = { ...valeurs, titre: valeurs.titre.trim(), description: valeurs.description.trim(), lieu: valeurs.lieu.trim() };
    const probleme = erreursSession(resultat, Math.min(session?.participants.length ?? 0, session?.places ?? 0));
    if (probleme) return setErreur(probleme);
    onEnregistrer(resultat);
  }

  return (
    <form onSubmit={enregistrer} noValidate>
      <h2 id={titreId}>{session ? "Modifier la session" : "Nouvelle session d'atelier"}</h2>
      <Champ id={ids.titre} label="Titre de l'atelier" requis>
        <input {...champ("titre")} maxLength={80} placeholder="Ex. : Mes démarches en ligne" />
      </Champ>
      <Champ id={ids.description} label="Programme (facultatif)">
        <textarea id={ids.description} rows={2} maxLength={250} value={valeurs.description} onChange={(evenement) => modifier({ description: evenement.target.value })} />
      </Champ>
      <div className="form-ligne">
        <Champ id={ids.date} label="Date" requis><input type="date" {...champ("date")} /></Champ>
        <Champ id={ids.debut} label="De" requis><input type="time" {...champ("debut")} /></Champ>
        <Champ id={ids.fin} label="À" requis><input type="time" {...champ("fin")} /></Champ>
        <Champ id={ids.places} label="Places" requis>
          <input id={ids.places} type="number" min={1} max={50} value={valeurs.places} onChange={(evenement) => modifier({ places: Number(evenement.target.value) })} />
        </Champ>
      </div>
      <div className="form-ligne">
        <Champ id={ids.lieu} label="Lieu" requis><input {...champ("lieu")} placeholder="Agence, salle, en visioconférence…" /></Champ>
        <Champ id={ids.animateur} label="Animé par">
          <select id={ids.animateur} value={valeurs.animateur} onChange={(evenement) => modifier({ animateur: evenement.target.value })}>
            {[...new Set([valeurs.animateur, ...animateurs])].map((nom) => <option key={nom}>{nom}</option>)}
          </select>
        </Champ>
      </div>
      {erreur && <Message type="erreur">{erreur}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onFermer}>Annuler</button>
        <button type="submit" className="btn">{session ? "Enregistrer" : "Programmer la session"}</button>
      </div>
    </form>
  );
}
