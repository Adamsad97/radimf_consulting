import { signOut } from "@/app/actions/authentication";

/** Déconnexion (action serveur) : ferme la session et revient à l'accueil. */
export default function SignOutButton() {
  return (
    <form action={signOut}>
      <button type="submit" className="btn btn-outline sign-out-button">
        Se déconnecter
      </button>
    </form>
  );
}
