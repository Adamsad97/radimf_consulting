import IconeTrombone from "@/components/icones/IconeTrombone";
import ConversationDetails from "@/components/messaging/ConversationDetails";
import type { ConversationSummary } from "@/lib/conversations";

type Props = {
  conversations: ConversationSummary[];
  selectedId: string | null;
  /** Vu par un agent : une réponse de l'agence peut venir d'un collègue. */
  isStaff: boolean;
  onSelect: (conversationId: string) => void;
};

/** Conversations, la plus récemment active d'abord, avec un extrait du dernier message et les non-lus. */
export default function ConversationList({ conversations, selectedId, isStaff, onSelect }: Props) {
  return (
    <ul className="conversations" aria-label="Conversations">
      {conversations.map((conversation) => {
        const { id, subject, unreadCount, lastMessage } = conversation;
        const isSelected = id === selectedId;
        return (
          <li key={id}>
            <button type="button" className={isSelected ? "conversation conversation-active" : "conversation"} aria-current={isSelected ? "true" : undefined}
              onClick={() => onSelect(id)}>
              <span className="conversation-head">
                <span className="conversation-subject">{subject}</span>
                {unreadCount > 0 && !isSelected && (
                  <span className="unread-badge">
                    {unreadCount}<span className="texte-masque"> non lu</span>
                  </span>
                )}
              </span>
              <ConversationDetails conversation={conversation} />
              {lastMessage && (
                <span className="conversation-excerpt">
                  {lastMessage.isMine && (isStaff ? "RADIMF : " : "Vous : ")}
                  {lastMessage.excerpt || <><IconeTrombone className="icon icon-en-ligne" />{lastMessage.attachmentName}</>}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
