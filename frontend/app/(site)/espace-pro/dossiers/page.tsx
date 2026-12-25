import type { Metadata } from "next";
import CaseFileList from "@/components/case-files/CaseFileList";

export const metadata: Metadata = {
  title: "Dossiers",
};

export default function CaseFileListPage() {
  return (
    <>
      <h2>Dossiers</h2>
      <CaseFileList />
    </>
  );
}
