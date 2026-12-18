import type { Metadata } from "next";
import SuiviEnvois from "@/components/admin/SuiviEnvois";

export const metadata: Metadata = {
  title: "E-mails envoyés",
};

export default function EnvoisPage() {
  return (
    <>
      <h2>E-mails envoyés</h2>
      <SuiviEnvois />
    </>
  );
}
