"use client";

import Link from "next/link";
import { useState } from "react";
import { nomAgentAffecte } from "@/lib/affectations";
import DonneeMasquee from "@/components/ui/DonneeMasquee";
import { emailMasque, etatCompte, identifiantMasque, libellesRole, nomCompte, type Compte } from "@/lib/comptes";
import { inscrireJournal } from "@/lib/journal";
import Pictogramme from "@/components/icones/Pictogramme";

import { majuscule } from "@/lib/texte";
import IconeChevron from "@/components/icones/IconeChevron";
type Props = {
  compte: Compte;
  onModifier: () => void;
  onActiver: (actif: boolean) => void;
  /** Identifiant oublié : renvoyé à l'adresse de contact (l'administrateur n'a pas à le lire). */
  onRenvoyerIdentifiant: () => void;
};

/** Un compte : identité, rôle, activité, actions. */
export default function CarteCompte({ compte, onModifier, onActiver, onRenvoyerIdentifiant }: Props) {
  const [renvoi, setRenvoi] = useState<"repos" | "envoi" | "envoye">("repos");

  // Envoi animé (l'icône s'envole), puis « Envoyé » quelques secondes avant de revenir au repos.
  function renvoyer() {
    setRenvoi("envoi");
    setTimeout(() => {
      onRenvoyerIdentifiant();
      setRenvoi("envoye");
      setTimeout(() => setRenvoi("repos"), 2500);
    }, 800);
  }

  // TODO : données stockées chiffrées ; l'API les déchiffre à la demande et inscrit la consultation au journal.
  const consulter = (action: string) => () =>
    inscrireJournal({ auteur: "Vous", role: "admin", type: "compte", action, objet: nomCompte(compte) });

  const suivi =
    compte.role === "agent"
      ? `${compte.beneficiaires} ${compte.beneficiaires > 1 ? "bénéficiaires suivis" : "bénéficiaire suivi"} · `
      : "";

  return (
    <li className="demande compte">
      <span className="file-infos">
        <span className="file-name">
          {nomCompte(compte)}
          {compte.estMoi && <span className="pill pill-neutre pill-apres">Votre compte</span>}
        </span>
        <span className="file-meta">
          {majuscule(`${suivi}créé le ${compte.creeLe} · dernière connexion : ${compte.derniereConnexion}`)}
        </span>
        <span className="file-meta compte-donnee">
          E-mail :
          <DonneeMasquee valeur={compte.email} masque={emailMasque(compte.email)} description={`l'adresse e-mail de ${nomCompte(compte)}`}
            onAfficher={consulter("Adresse e-mail consultée")} />
        </span>
        <span className="file-meta compte-donnee">
          Identifiant :
          <DonneeMasquee valeur={compte.identifiant} masque={identifiantMasque(compte.identifiant)} description={`l'identifiant de ${nomCompte(compte)}`}
            onAfficher={consulter("Identifiant de connexion consulté")} />
          <button type="button" className={`bouton-renvoi bouton-renvoi-${renvoi}`} onClick={renvoyer} disabled={renvoi !== "repos"}
            aria-label={`Renvoyer l'identifiant de ${nomCompte(compte)}`}>
            <Pictogramme nom={renvoi === "envoye" ? "coche" : "envoi"} />
            {renvoi === "envoi" ? "Envoi…" : renvoi === "envoye" ? "Envoyé" : "Renvoyer l'identifiant"}
          </button>
        </span>
        {compte.suspension && !compte.actif && (
          <span className="file-meta">
            Compte suspendu depuis le {compte.suspension.depuis} ({compte.suspension.motif}) · suppléance : {nomAgentAffecte(compte.suspension.suppleantId)}
          </span>
        )}
        {etatCompte(compte) === "desactive" && compte.role === "agent" && compte.beneficiaires > 0 && (
          <Link href={`/espace-admin/affectations/${compte.id}`} className="file-meta lien-fort">Réaffecter ses bénéficiaires<IconeChevron sens="droite" className="icon icon-apres" /></Link>
        )}
      </span>
      <span className={compte.role === "admin" ? "pill" : "pill pill-neutre"}>{libellesRole[compte.role]}</span>
      <span className="piece-actions">
        <button type="button" className="file-action" onClick={onModifier}>
          Modifier
        </button>
        {compte.actif ? (
          !compte.estMoi && (
            <button type="button" className="file-action file-action-danger" onClick={() => onActiver(false)}>
              {compte.role === "agent" ? "Bloquer" : "Désactiver"}
            </button>
          )
        ) : (
          <button type="button" className="file-action" onClick={() => onActiver(true)}>
            Réactiver
          </button>
        )}
      </span>
    </li>
  );
}
