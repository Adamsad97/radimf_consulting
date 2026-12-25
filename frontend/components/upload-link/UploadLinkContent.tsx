import Link from "next/link";
import UploadLinkDeposit from "@/components/upload-link/UploadLinkDeposit";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import { callApi } from "@/lib/api-client";
import type { PublicSettings } from "@/lib/public-settings";

type LinkCheck =
  | { status: "active"; caseFileReference: string; expiresAt: string; maskedEmail: string | null }
  | { status: "expired" | "used" | "unknown" };

const unavailableReasons = {
  expired: "Ce lien a expiré.",
  used: "Ce lien a déjà été utilisé : il ne permet qu'un seul envoi.",
  unknown: "Ce lien n'est pas valide.",
};

/** Lien d'envoi vérifié par l'API à chaque visite : à placer dans <Suspense>. */
export default async function UploadLinkContent({ token }: { token: string }) {
  const [link, settings] = await Promise.all([
    callApi<LinkCheck>("POST", "/upload-links/check", { token }),
    callApi<PublicSettings>("GET", "/public-settings"),
  ]);
  if (!link.isSuccess && link.status !== 400) return <ApiFailureMessage failure={link} signInPath="/connexion" />;
  if (!settings.isSuccess) return <ApiFailureMessage failure={settings} signInPath="/connexion" />;
  if (link.isSuccess && link.data.status === "active" && link.data.maskedEmail) {
    const { caseFileReference, expiresAt, maskedEmail } = link.data;
    return <UploadLinkDeposit {...{ token, caseFileReference, expiresAt, maskedEmail }} rules={settings.data.acceptedDocuments} />;
  }
  // Un lien actif sans adresse e-mail ne peut pas recevoir de code ; 400 : adresse trop longue ou vide.
  const status = link.isSuccess && link.data.status !== "active" ? link.data.status : "unknown";
  return (
    <div className="booking">
      <h2>Lien indisponible</h2>
      <p>{unavailableReasons[status]}</p>
      <p>
        Contactez RADIMF pour recevoir un nouveau lien d&apos;envoi sécurisé.
      </p>
      <Link href="/contact" className="btn">
        Contacter RADIMF
      </Link>
    </div>
  );
}
