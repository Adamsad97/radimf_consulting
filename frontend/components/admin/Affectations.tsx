"use client";

import { useRouter, useSearchParams } from "next/navigation";
import RepartitionAgents from "@/components/admin/RepartitionAgents";
import RechercheBeneficiaire from "@/components/beneficiaires/RechercheBeneficiaire";
import Message from "@/components/ui/Message";
import Section from "@/components/ui/Section";
import { agentsAffectables, compterParAgent, nomAgentAffecte } from "@/lib/affectations";
import { dernierRecapitulatif, groupeDe, useAffectations } from "@/lib/affectations-memoire";
import { depuisDateIso } from "@/lib/dates";
import { jourLong } from "@/lib/rendez-vous";
import { finirPhrase } from "@/lib/texte";
import { rememberPrefill } from "@/lib/new-beneficiary-prefill";

/**
 * Page d'ensemble des affectations : charge de chaque agent et recherche
 * d'un bénéficiaire. La réaffectation se fait sur la page de chaque agent.
 * Aucun nom n'est affiché ici tant qu'aucune recherche n'est faite.
 */
export default function Affectations() {
  const router = useRouter();
  const parametres = useSearchParams();
  const affectations = useAffectations();
  const confies = Number(parametres.get("confies") ?? 0);
  const vers = parametres.get("vers");

  return (
    <>
      {confies > 0 && vers && (
        <Message type="succes">
          {finirPhrase(`${confies} bénéficiaire${confies > 1 ? "s" : ""} confié${confies > 1 ? "s" : ""} à ${nomAgentAffecte(vers)}`)}
          {texteRdv(Number(parametres.get("rdv") ?? 0), Number(parametres.get("deplaces") ?? 0), Number(parametres.get("nouveaux") ?? 0))}
        </Message>
      )}
      {confies > 0 && dernierRecapitulatif().length > 0 && (
        <div className="recap-creneaux">
          <h3>Rendez-vous à communiquer</h3>
          <ul>
            {dernierRecapitulatif().map((creneauCommunique) => (
              <li key={`${creneauCommunique.nom}-${creneauCommunique.date}-${creneauCommunique.heure}`}>
                <strong>{creneauCommunique.nom}</strong> : {jourLong(depuisDateIso(creneauCommunique.date))} à {creneauCommunique.heure}, avec {creneauCommunique.agent}
              </li>
            ))}
          </ul>
        </div>
      )}

      <Section titre="Répartition">
        <RepartitionAgents agents={agentsAffectables()} nombres={compterParAgent(affectations)} />
      </Section>

      <Section
        titre="Retrouver ou ajouter un bénéficiaire"
      >
        <RechercheBeneficiaire
          requis={false}
          lienResultat={(id) => `/espace-admin/affectations/${groupeDe(id)}?selection=${id}`}
          onNouveau={({ prenoms, nom }) => {
            rememberPrefill({ firstName: prenoms, lastName: nom });
            router.push("/espace-admin/affectations/nouveau");
          }}
        />
      </Section>
    </>
  );
}

/** « 2 rendez-vous transférés, dont 1 sur un nouveau créneau. 1 nouveau rendez-vous programmé. » */
function texteRdv(transferes: number, deplaces: number, nouveaux = 0): string {
  let texte = "";
  if (transferes > 0) {
    const pluriel = transferes > 1 ? "s" : "";
    const dont = deplaces > 0 ? `, dont ${deplaces} sur un nouveau créneau` : ", aux mêmes créneaux";
    texte += ` ${transferes} rendez-vous à venir transféré${pluriel}${dont}.`;
  }
  if (nouveaux > 0) texte += ` ${nouveaux} nouveau${nouveaux > 1 ? "x" : ""} rendez-vous programmé${nouveaux > 1 ? "s" : ""}.`;
  return texte;
}
