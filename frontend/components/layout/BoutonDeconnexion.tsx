import { deconnecter } from "@/app/actions/auth";

/** Déconnexion (action serveur) : supprime la session et revient à l'accueil. */
export default function BoutonDeconnexion() {
  return (
    <form action={deconnecter}>
      <button type="submit" className="btn btn-outline deconnexion">
        Se déconnecter
      </button>
    </form>
  );
}
