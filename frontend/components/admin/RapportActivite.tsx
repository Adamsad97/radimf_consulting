"use client";

import { useState } from "react";
import { useAgency } from "@/components/layout/AgencyProvider";
import IconeTelechargement from "@/components/icones/IconeTelechargement";
import { libellesEtat } from "@/lib/comptes";
import { telechargerCsv } from "@/lib/telechargement";
import { formatDateLongue } from "@/lib/dates";
import { site } from "@/lib/site";
import { chargeParAgent, chiffresCles, dossiersParType, libellePeriodeRapport, libellesPeriode, type Periode } from "@/lib/statistiques";

const themes = { rendezVous: "Rendez-vous", beneficiairesDossiers: "Bénéficiaires et dossiers", messagerie: "Messagerie" } as const;

/**
 * Rapport d'activité d'une période, prêt à transmettre (financeurs, partenaires) :
 * imprimable ou enregistrable en PDF par le navigateur, et exportable en CSV.
 * `maintenant` (ISO) est fourni par la page : il date le rapport et nomme la période.
 */
export default function RapportActivite({ maintenant }: { maintenant: string }) {
  const agency = useAgency();
  const [periode, setPeriode] = useState<Periode>("mois");
  const jour = new Date(maintenant);
  const titrePeriode = libellePeriodeRapport(periode, jour);
  const chiffres = chiffresCles(periode);
  const types = dossiersParType(periode);
  const totalTypes = types.reduce((cumul, type) => cumul + type.valeur, 0);
  const agents = chargeParAgent(periode);

  function exporter() {
    telechargerCsv(`rapport-activite-radimf-${titrePeriode.replaceAll(" ", "-")}.csv`, [
      [`Rapport d'activité RADIMF — ${titrePeriode}`],
      [],
      ...(Object.keys(themes) as (keyof typeof themes)[]).flatMap((theme) => [
        [themes[theme]],
        ...chiffres[theme].map((chiffreCle) => [chiffreCle.libelle, chiffreCle.valeur, chiffreCle.detail]),
        [],
      ]),
      ["Dossiers en cours, par type", "Nombre", "Part"],
      ...types.map((type) => [type.libelle, type.valeur, `${Math.round((type.valeur / totalTypes) * 100)} %`]),
      [],
      ["Agent", "État", "Bénéficiaires", "Rendez-vous", "Dossiers en cours"],
      ...agents.map((agent) => [agent.nom, libellesEtat[agent.etat], agent.beneficiaires, agent.rendezVous, agent.dossiers]),
    ]);
  }

  return (
    <>
      <div className="rapport-actions">
        <div className="onglets" role="tablist" aria-label="Période du rapport">
          {(Object.keys(libellesPeriode) as Periode[]).map((periodePossible) => (
            <button key={periodePossible} type="button" role="tab" aria-selected={periode === periodePossible}
              className={periode === periodePossible ? "onglet onglet-actif bouton-lien" : "onglet bouton-lien"} onClick={() => setPeriode(periodePossible)}>
              {libellesPeriode[periodePossible]}
            </button>
          ))}
        </div>
        <div className="booking-actions">
          <button type="button" className="btn" onClick={() => window.print()}>Imprimer / PDF</button>
          <button type="button" className="btn btn-outline rapport-export" onClick={exporter}>
            <IconeTelechargement />
            Exporter (CSV)
          </button>
        </div>
      </div>

      <article className="rapport" aria-labelledby="rapport-titre">
        <header className="rapport-entete">
          <p className="rapport-marque">{agency.name}<small>{site.tagline}</small></p>
          <h3 id="rapport-titre">Rapport d&apos;activité</h3>
          <p className="rapport-periode">{titrePeriode}</p>
          <p className="file-meta">Établi le {formatDateLongue.format(jour)} · {agency.serviceArea}</p>
        </header>

        {(Object.keys(themes) as (keyof typeof themes)[]).map((theme) => (
          <section key={theme} className="rapport-section">
            <h4>{themes[theme]}</h4>
            <ul className="chiffres-cles">
              {chiffres[theme].map((chiffreCle) => (
                <li key={chiffreCle.id} className="chiffre-cle">
                  <span className="chiffre-cle-libelle">{chiffreCle.libelle}</span>
                  <span className="chiffre-cle-valeur">{chiffreCle.valeur}</span>
                  <span className="file-meta">{chiffreCle.detail}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <section className="rapport-section">
          <h4>Dossiers en cours, par type</h4>
          <div className="tableau-defilant">
            <table className="tableau-stats">
              <thead>
                <tr><th scope="col">Type de dossier</th><th scope="col">Nombre</th><th scope="col">Part</th></tr>
              </thead>
              <tbody>
                {types.map((type) => (
                  <tr key={type.libelle}>
                    <th scope="row">{type.libelle}</th>
                    <td>{type.valeur}</td>
                    <td>{Math.round((type.valeur / totalTypes) * 100)} %</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr><th scope="row">Total</th><td>{totalTypes}</td><td>100 %</td></tr>
              </tfoot>
            </table>
          </div>
        </section>

        {/* Document à imprimer : tous les agents, sans pagination. */}
        <section className="rapport-section">
          <h4>Activité des agents</h4>
          <div className="tableau-defilant">
            <table className="tableau-stats">
              <thead>
                <tr>
                  <th scope="col">Agent</th><th scope="col">Bénéficiaires</th><th scope="col">Rendez-vous</th><th scope="col">Dossiers en cours</th>
                </tr>
              </thead>
              <tbody>
                {agents.map((agent) => (
                  <tr key={agent.nom}>
                    <th scope="row">
                      {agent.nom}
                      {agent.etat !== "actif" && <span className="pill pill-a-faire pill-apres">{libellesEtat[agent.etat]}</span>}
                    </th>
                    <td>{agent.beneficiaires}</td>
                    <td>{agent.rendezVous}</td>
                    <td>{agent.dossiers}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </article>
    </>
  );
}
