import type { Metadata } from "next";
import Messagerie from "@/components/messagerie/Messagerie";
import { mesConversations } from "@/lib/messagerie";

export const metadata: Metadata = {
  title: "Messagerie",
};

export default function MessageriePage() {
  return (
    <>
      <h2>Messagerie</h2>
      <Messagerie conversationsInitiales={mesConversations()} />
    </>
  );
}
