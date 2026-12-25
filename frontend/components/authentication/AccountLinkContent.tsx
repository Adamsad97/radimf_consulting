import Link from "next/link";
import ChoosePasswordForm from "@/components/authentication/ChoosePasswordForm";
import Message from "@/components/ui/Message";
import { accountLinkLifetimes, checkAccountLink, type AccountLinkPurpose } from "@/lib/account-links";
import { describeApiFailure } from "@/lib/api-client";
import { fetchAgency } from "@/lib/fetch-agency";
import { finirPhrase } from "@/lib/texte";

type Props = {
  purpose: AccountLinkPurpose;
  token: string | undefined;
};

/**
 * Contenu d'une page ouverte depuis un lien (invitation ou mot de passe oublié) :
 * le lien est vérifié par l'API avant d'afficher le formulaire.
 */
export default async function AccountLinkContent({ purpose, token }: Props) {
  const link = await checkAccountLink(purpose, token);
  if (!link.isSuccess) return <Message type="alerte">{describeApiFailure(link)}</Message>;
  const isInvitation = purpose === "invitation";

  if (link.data.status !== "valid") {
    const { phoneNumber } = await fetchAgency();
    const isExpired = link.data.status === "expired";
    return (
      <>
        <h2>{isExpired ? "Ce lien a expiré" : "Ce lien n'est pas valable"}</h2>
        <p>
          {isExpired
            ? `Pour votre sécurité, ce lien n'est valable que ${accountLinkLifetimes[purpose]}.`
            : "Il est incomplet, a déjà été utilisé, ou a été remplacé par un lien plus récent."}
        </p>
        {isInvitation ? (
          <p>
            Demandez une nouvelle invitation à votre agent RADIMF, ou appelez le <strong>{phoneNumber}</strong>.
          </p>
        ) : (
          <p>Vous pouvez demander un nouveau lien.</p>
        )}
        <Link href={isInvitation ? "/connexion" : "/mot-de-passe-oublie"} className="btn btn-outline">
          {isInvitation ? "Aller à la connexion" : "Demander un nouveau lien"}
        </Link>
      </>
    );
  }

  const fullName = `${link.data.account.firstName} ${link.data.account.lastName}`;
  return (
    <>
      <h2>{isInvitation ? `Bienvenue, ${fullName}` : "Nouveau mot de passe"}</h2>
      <p className="hint">
        {isInvitation
          ? "Choisissez votre mot de passe pour activer votre compte. Vous serez ensuite connecté à votre espace."
          : finirPhrase(`Choisissez un nouveau mot de passe pour le compte de ${fullName}`)}
      </p>
      <ChoosePasswordForm purpose={purpose} token={token ?? ""} submitLabel={isInvitation ? "Activer mon compte" : "Enregistrer le mot de passe"} />
    </>
  );
}
