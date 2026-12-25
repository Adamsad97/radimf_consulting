import { dissociateBeneficiary } from "@/app/actions/case-files";
import type { CaseFileSectionProps } from "@/components/case-files/section-props";
import BoutonRetirer from "@/components/ui/BoutonRetirer";
import Section from "@/components/ui/Section";
import { getFullName } from "@/lib/person";

/** Dossier familial : personnes associées depuis leur fiche ; rien ne s'affiche s'il n'y en a aucune. */
export default function AssociatedBeneficiarySection({ caseFile: { id, beneficiary, associatedBeneficiaries }, isEditable, feedback }: CaseFileSectionProps) {
  if (associatedBeneficiaries.length === 0) return null;
  return (
    <Section titre="Autres personnes concernées" aide={`En ligne, seul le compte de ${getFullName(beneficiary)} donne accès au dossier.`}>
      <ul className="demandes">
        {associatedBeneficiaries.map((person) => (
          <li key={person.id} className="demande">
            <span className="file-name">{getFullName(person)}</span>
            {isEditable && (
              <BoutonRetirer description={`${getFullName(person)} du dossier`}
                onClick={() => feedback.run(() => dissociateBeneficiary(id, person.id), `${getFullName(person)} n'est plus associé(e) au dossier.`)} />
            )}
          </li>
        ))}
      </ul>
    </Section>
  );
}
