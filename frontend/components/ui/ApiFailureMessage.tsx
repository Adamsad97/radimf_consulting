import Link from "next/link";
import Message from "@/components/ui/Message";
import { describeApiFailure, type ApiFailure } from "@/lib/api-client";

/** Contenu qui n'a pas pu être lu dans l'API ; sans session, un lien mène à la connexion. */
export default function ApiFailureMessage({ failure, signInPath }: { failure: ApiFailure; signInPath: string }) {
  if (failure.status !== 401) return <Message type="alerte">{describeApiFailure(failure)}</Message>;
  return <Message type="info"><Link href={signInPath}>Connectez-vous</Link> pour afficher cette page.</Message>;
}
