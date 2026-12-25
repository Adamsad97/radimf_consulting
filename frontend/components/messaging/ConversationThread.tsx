"use client";

import { useEffect, useRef, type ReactNode } from "react";
import IconeChevron from "@/components/icones/IconeChevron";
import ConversationDetails from "@/components/messaging/ConversationDetails";
import MessageBubble from "@/components/messaging/MessageBubble";
import type { Conversation } from "@/lib/conversations";

type Props = {
  conversation: Conversation;
  /** Page de la messagerie : elle sert aussi les pièces jointes. */
  messagingPath: string;
  onBack: () => void;
  /** Zone de rédaction. */
  children: ReactNode;
};

/** Fil d'une conversation : messages, puis rédaction. */
export default function ConversationThread({ conversation, messagingPath, onBack, children }: Props) {
  const { id, subject, messages } = conversation;
  const listRef = useRef<HTMLUListElement>(null);

  // Affiche toujours le message le plus récent (défile la zone des messages, pas la page).
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length, id]);

  return (
    <section className="thread" aria-label={`Conversation : ${subject}`}>
      <div className="thread-head">
        <button type="button" className="retour thread-back" onClick={onBack}>
          <IconeChevron sens="gauche" className="icon icon-en-ligne" />
          Conversations
        </button>
        <h3 className="thread-subject">{subject}</h3>
        <ConversationDetails conversation={conversation} />
      </div>
      <ul ref={listRef} className="message-bubbles" aria-live="polite">
        {messages.map((message) => <MessageBubble key={message.id} message={message} messagesPath={`${messagingPath}/${id}/messages`} />)}
      </ul>
      {children}
    </section>
  );
}
