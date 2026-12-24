import type { ReactNode } from "react";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { fetchCurrentAccount } from "@/lib/session";

/** Contenu qui ne lit rien dans l'API avant la première action, réservé aux personnes connectées : à placer dans <Suspense>. */
export default async function SignedInContent({ signInPath, children }: { signInPath: string; children: ReactNode }) {
  const account = await fetchCurrentAccount();
  return account.isSuccess ? children : <ApiFailureMessage failure={account} signInPath={signInPath} />;
}
