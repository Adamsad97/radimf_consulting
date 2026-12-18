"use client";

import { useId, useState, type FormEvent } from "react";
import ComptesRendus from "@/components/demarches/ComptesRendus";
import Champ from "@/components/ui/Champ";
import Message from "@/components/ui/Message";
import Section from "@/components/ui/Section";
import { aujourdhuiFormate, nouvelIdDossier, type DossierAgent } from "@/lib/dossiers-agent";

type ListeComptesRendus = DossierAgent["comptesRendus"];

/** Comptes rendus : rédigés par l'agent, visibles par le bénéficiaire. */
export default function SectionComptesRendus({
  comptesRendus,
  modifiable,
  onChange,
}: {
  comptesRendus: ListeComptesRendus;
  modifiable: boolean;
  onChange: (comptesRendus: ListeComptesRendus, message: string) => void;
}) {
  const ids = { titre: useId(), contenu: useId() };
  const [redaction, setRedaction] = useState(false);
  const [titre, setTitre] = useState("");
  const [contenu, setContenu] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);

  function publier(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!titre.trim() || !contenu.trim()) {
      setErreur("Indiquez un titre et le contenu du compte rendu.");
      return;
    }
    // TODO : enregistrer le compte rendu via l'API (le bénéficiaire est notifié).
    onChange([{ id: nouvelIdDossier("c"), date: aujourdhuiFormate(), titre: titre.trim(), contenu: contenu.trim() }, ...comptesRendus],
      "Compte rendu publié : le bénéficiaire peut le consulter dans son espace.");
    setTitre("");
    setContenu("");
    setRedaction(false);
  }

  return (
    <Section titre="Comptes rendus" aide="Visibles par le bénéficiaire.">
      <ComptesRendus comptesRendus={comptesRendus} />
      {modifiable && !redaction && (
        <button type="button" className="btn btn-outline" onClick={() => setRedaction(true)}>
          Rédiger un compte rendu
        </button>
      )}
      {redaction && (
        <form className="form-ligne form-colonne" onSubmit={publier} noValidate>
          <Champ id={ids.titre} label="Titre" requis>
            <input id={ids.titre} placeholder="Ex. : rendez-vous du 26 novembre" value={titre}
              onChange={(evenement) => { setTitre(evenement.target.value); setErreur(null); }} />
          </Champ>
          <Champ id={ids.contenu} label="Contenu" requis>
            <textarea id={ids.contenu} value={contenu} onChange={(evenement) => { setContenu(evenement.target.value); setErreur(null); }} />
          </Champ>
          {erreur && <Message type="erreur">{erreur}</Message>}
          <div className="booking-actions">
            <button type="button" className="btn btn-outline" onClick={() => setRedaction(false)}>
              Annuler
            </button>
            <button type="submit" className="btn">
              Publier le compte rendu
            </button>
          </div>
        </form>
      )}
    </Section>
  );
}
