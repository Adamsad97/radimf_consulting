import type { Metadata } from "next";
import Messagerie from "@/components/messagerie/Messagerie";
import { conversationsAgent } from "@/lib/messagerie-agent";

export const metadata: Metadata = {
  title: "Messagerie",
};

export default function MessagerieAgentPage() {
  return (
    <>
      <h2>Messagerie</h2>
      <Messagerie conversationsInitiales={conversationsAgent()} agent />
    </>
  );
}
