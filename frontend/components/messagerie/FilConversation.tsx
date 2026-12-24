"use client";

import { useEffect, useRef } from "react";
import BulleMessage from "@/components/messagerie/BulleMessage";
import Redaction from "@/components/messagerie/Redaction";
import type { Conversation } from "@/lib/messagerie";
import IconeChevron from "@/components/icones/IconeChevron";

type Props = {
  conversation: Conversation;
  onRetour: () => void;
  onEnvoyer: (texte: string, pieceJointe?: File) => void;
  /** « libre » (agents) ou « confidentielle » (bénéficiaires) : voir <Redaction>. */
  pieceJointe: "libre" | "confidentielle";
};

/** Fil d'une conversation : messages + rédaction. */
export default function FilConversation({ conversation, onRetour, onEnvoyer, pieceJointe }: Props) {
  const listeRef = useRef<HTMLUListElement>(null);

  // Affiche toujours le message le plus récent (défile la zone des messages, pas la page).
  useEffect(() => {
    const liste = listeRef.current;
    if (liste) liste.scrollTop = liste.scrollHeight;
  }, [conversation.messages.length, conversation.id]);

  return (
    <section className="fil" aria-label={`Conversation : ${conversation.sujet}`}>
      <div className="fil-entete">
        <button type="button" className="retour fil-retour" onClick={onRetour}>
          <IconeChevron sens="gauche" className="icon icon-en-ligne" />
          Conversations
        </button>
        <h3 className="fil-sujet">{conversation.sujet}</h3>
        {(conversation.interlocuteur || conversation.dossier) && (
          <span className="conversation-meta">
            {[conversation.interlocuteur, conversation.dossier && `Dossier ${conversation.dossier}`]
              .filter(Boolean)
              .join(" · ")}
          </span>
        )}
      </div>
      <ul ref={listeRef} className="bulles" aria-live="polite">
        {conversation.messages.map((message) => (
          <BulleMessage key={message.id} message={message} interlocuteur={conversation.interlocuteur} />
        ))}
      </ul>
      <Redaction onEnvoyer={onEnvoyer} pieceJointe={pieceJointe} />
    </section>
  );
}
