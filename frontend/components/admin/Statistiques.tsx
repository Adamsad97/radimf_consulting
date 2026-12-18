"use client";

import { useState } from "react";
import BarresHorizontales from "@/components/admin/BarresHorizontales";
import ChargeAgents from "@/components/admin/ChargeAgents";
import BlocTableau from "@/components/ui/BlocTableau";
import { chargeParAgent, chiffresCles, dossiersParType, libellesPeriode, type ChiffreCle, type Periode } from "@/lib/statistiques";

/** Chiffres d'un thème, en petites cartes. */
function Chiffres({ chiffres }: { chiffres: ChiffreCle[] }) {
  return (
    <ul className="chiffres-cles">
      {chiffres.map((chiffreCle) => (
        <li key={chiffreCle.id} className="chiffre-cle">
          <span className="chiffre-cle-libelle">{chiffreCle.libelle}</span>
          <span className="chiffre-cle-valeur">{chiffreCle.valeur}</span>
          <span className="file-meta">{chiffreCle.detail}</span>
        </li>
      ))}
    </ul>
  );
}

/** Supervision, sur une période : un bloc par thème (rendez-vous, bénéficiaires et dossiers, messagerie, types, agents). */
export default function Statistiques() {
  const [periode, setPeriode] = useState<Periode>("mois");
  const chiffres = chiffresCles(periode);

  return (
    <>
      <div className="onglets" role="tablist" aria-label="Période">
        {(Object.keys(libellesPeriode) as Periode[]).map((periodePossible) => (
          <button key={periodePossible} type="button" role="tab" aria-selected={periode === periodePossible}
            className={periode === periodePossible ? "onglet onglet-actif bouton-lien" : "onglet bouton-lien"} onClick={() => setPeriode(periodePossible)}>
            {libellesPeriode[periodePossible]}
          </button>
        ))}
      </div>

      <div className="colonnes-tableau">
        <BlocTableau titre="Rendez-vous" ton="vert" avecMarge large lien={{ href: "/espace-admin/agendas", libelle: "Agendas" }}>
          <Chiffres chiffres={chiffres.rendezVous} />
        </BlocTableau>
        <BlocTableau titre="Bénéficiaires et dossiers" ton="sable" avecMarge large lien={{ href: "/espace-admin/dossiers", libelle: "Dossiers" }}>
          <Chiffres chiffres={chiffres.beneficiairesDossiers} />
        </BlocTableau>
        <BlocTableau titre="Messagerie" ton="creme" avecMarge>
          <Chiffres chiffres={chiffres.messagerie} />
        </BlocTableau>
        <BlocTableau titre="Dossiers en cours, par type" ton="sombre" avecMarge>
          <BarresHorizontales description="Dossiers en cours, par type" lignes={dossiersParType(periode)} />
        </BlocTableau>
        <BlocTableau titre="Charge des agents" ton="creme" avecMarge large lien={{ href: "/espace-admin/comptes", libelle: "Comptes" }}>
          <ChargeAgents agents={chargeParAgent(periode)} />
        </BlocTableau>
      </div>
    </>
  );
}
