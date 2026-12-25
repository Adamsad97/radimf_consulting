"use client";

import Link from "next/link";
import BeneficiaryContactDetails from "@/components/beneficiaries/BeneficiaryContactDetails";
import CaseFileStatus from "@/components/case-files/CaseFileStatus";
import PersonalData from "@/components/beneficiaries/PersonalData";
import SupportHistory from "@/components/beneficiaries/SupportHistory";
import LienRetour from "@/components/ui/LienRetour";
import LigneInfo from "@/components/ui/LigneInfo";
import { useActionFeedback } from "@/components/ui/useActionFeedback";
import Vide from "@/components/ui/Vide";
import { getAssignmentPath } from "@/lib/assignments";
import type { Beneficiary, RegisteredWorkshop, SupportEvent } from "@/lib/beneficiaries";
import type { CaseFileSummary } from "@/lib/case-files";
import { formatTimeSlot } from "@/lib/format-date-time";
import { getFullName } from "@/lib/person";

function describeRegistration({ isCancelled, isOnWaitingList, attendance }: RegisteredWorkshop): string {
  if (isCancelled) return "Session annulée";
  if (isOnWaitingList) return "Liste d'attente";
  return attendance ? { present: "Présent(e)", absent: "Absent(e)" }[attendance] : "Inscrit(e)";
}

type Props = { beneficiary: Beneficiary; caseFiles: CaseFileSummary[]; workshops: RegisteredWorkshop[]; events: SupportEvent[] };

/**
 * Fiche d'un bénéficiaire vue par l'administrateur : coordonnées (masquées, modifiables), agent référent,
 * TOUS ses dossiers quel que soit l'agent, ateliers suivis, historique et données personnelles (RGPD).
 */
export default function AdministratorBeneficiaryRecord({ beneficiary, caseFiles, workshops, events }: Props) {
  const feedback = useActionFeedback();
  const { referentAgent, anonymizedAt } = beneficiary;

  return (
    <>
      <LienRetour href="/espace-admin/beneficiaires">Bénéficiaires</LienRetour>
      <h2>{getFullName(beneficiary)}</h2>
      {feedback.message}

      <h3>Coordonnées</h3>
      <BeneficiaryContactDetails beneficiary={beneficiary} feedback={feedback} />

      {!anonymizedAt && (
        <>
          <h3 className="section-titre">Agent référent</h3>
          <LigneInfo label={referentAgent ? getFullName(referentAgent) : "Non affecté"}>
            <Link href={getAssignmentPath(referentAgent?.id, beneficiary.id)} className="file-action">{referentAgent ? "Réaffecter" : "Affecter"}</Link>
          </LigneInfo>
        </>
      )}

      <h3 className="section-titre">Dossiers</h3>
      {caseFiles.length > 0 ? (
        <ul className="demandes">
          {caseFiles.map((caseFile) => (
            <li key={caseFile.id} className="demande">
              <span className="file-infos">
                <span className="file-name">{caseFile.title}</span>
                <span className="file-meta">{caseFile.reference} · {getFullName(caseFile.agent)}</span>
              </span>
              <CaseFileStatus caseFile={caseFile} />
            </li>
          ))}
        </ul>
      ) : (
        <Vide>Aucun dossier.</Vide>
      )}

      {!anonymizedAt && (
        <>
          <h3 className="section-titre">Ateliers</h3>
          {workshops.length > 0 ? (
            <ul className="demandes">
              {workshops.map((workshop) => (
                <li key={workshop.sessionId} className="demande">
                  <span className="file-infos">
                    <span className="file-name">{workshop.title}</span>
                    <span className="file-meta">{formatTimeSlot(workshop)}</span>
                  </span>
                  <span className="pill pill-neutre">{describeRegistration(workshop)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Vide>Aucun atelier.</Vide>
          )}

          <h3 className="section-titre">Historique des accompagnements</h3>
          <SupportHistory events={events} />
        </>
      )}

      <h3 className="section-titre">Données personnelles (RGPD)</h3>
      <PersonalData beneficiary={beneficiary} feedback={feedback} />
    </>
  );
}
