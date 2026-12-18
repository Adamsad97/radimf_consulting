import Link from "next/link";
import FormMotDePasse from "@/components/connexion/FormMotDePasse";
import { VALIDITE, lireJeton, type TypeJeton } from "@/lib/jetons-demo";
import { site } from "@/lib/site";
import { finirPhrase } from "@/lib/texte";

type Props = {
  type: TypeJeton;
  jeton: string | undefined;
};

/**
 * Contenu d'une page ouverte depuis un lien (invitation ou mot de passe oublié) :
 * le lien est vérifié côté serveur avant d'afficher le formulaire.
 */
export default function PageLien({ type, jeton }: Props) {
  const compte = lireJeton(type, jeton);
  const invitation = type === "invitation";

  if (!compte || compte === "expire") {
    return (
      <>
        <h2>{compte === "expire" ? "Ce lien a expiré" : "Ce lien n'est pas valable"}</h2>
        <p>
          {compte === "expire"
            ? `Pour votre sécurité, ce lien n'est valable que ${VALIDITE[type]}.`
            : "Il est incomplet, a déjà été utilisé, ou a été remplacé par un lien plus récent."}
        </p>
        {invitation ? (
          <p>
            Demandez une nouvelle invitation à votre agent RADIMF, ou appelez le <strong>{site.phone}</strong>.
          </p>
        ) : (
          <p>Vous pouvez demander un nouveau lien.</p>
        )}
        <Link href={invitation ? "/connexion" : "/mot-de-passe-oublie"} className="btn btn-outline">
          {invitation ? "Aller à la connexion" : "Demander un nouveau lien"}
        </Link>
      </>
    );
  }

  return (
    <>
      <h2>{invitation ? `Bienvenue, ${compte.nom}` : "Nouveau mot de passe"}</h2>
      <p className="hint">
        {invitation
          ? "Choisissez votre mot de passe pour activer votre compte. Vous serez ensuite connecté à votre espace."
          : finirPhrase(`Choisissez un nouveau mot de passe pour le compte de ${compte.nom}`)}
      </p>
      <FormMotDePasse type={type} jeton={jeton ?? ""} libelleBouton={invitation ? "Activer mon compte" : "Enregistrer le mot de passe"} />
    </>
  );
}
