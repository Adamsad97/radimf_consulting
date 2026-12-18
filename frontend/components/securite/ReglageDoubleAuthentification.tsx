import { doubleAuthentificationActive } from "@/app/actions/auth";
import DoubleAuthentification from "@/components/securite/DoubleAuthentification";
import type { Role } from "@/lib/session";

/** Réglage lu à la visite (cookie) : à placer dans <Suspense>, comme l'exige Next.js 16 (Cache Components). */
export default async function ReglageDoubleAuthentification({ compteId, role, auteur }: { compteId: string; role: Role; auteur: string }) {
  return <DoubleAuthentification compteId={compteId} role={role} activeAuDepart={await doubleAuthentificationActive(compteId, role)} auteur={auteur} />;
}
