import Link from "next/link";
import SurveyByLink from "@/components/satisfaction/SurveyByLink";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi } from "@/lib/api-client";
import type { Survey, SurveyQuestion } from "@/lib/surveys";

/** Lien vérifié par l'API à chaque visite : à placer dans <Suspense>. */
export default async function SurveyByLinkContent({ token }: { token: string }) {
  const link = await callApi<{ survey: Survey; questions: SurveyQuestion[] }>("POST", "/survey-links/check", { token });
  if (link.isSuccess) return <SurveyByLink token={token} {...link.data} />;
  // 400 : adresse trop longue ou vide.
  if (link.status !== 404 && link.status !== 400) return <ApiFailureMessage failure={link} signInPath="/connexion" />;
  return (
    <div className="booking">
      <h2>Lien indisponible</h2>
      <p>Ce lien n&apos;est pas valide, ou vous avez déjà répondu à ce questionnaire.</p>
      <Link href="/contact" className="btn">Contacter RADIMF</Link>
    </div>
  );
}
