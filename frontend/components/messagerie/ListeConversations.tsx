import { trierParDate } from "@/lib/dates";
import type { Conversation } from "@/lib/messagerie";
import IconeTrombone from "@/components/icones/IconeTrombone";

type Props = {
  conversations: Conversation[];
  selection: string | null;
  onChoisir: (id: string) => void;
};

/** Liste des conversations, la plus récemment active d'abord, avec extrait du dernier message et non-lus. */
export default function ListeConversations({ conversations, selection, onChoisir }: Props) {
  return (
    <ul className="conversations" aria-label="Conversations">
      {trierParDate(conversations, (conversation) => conversation.messages.at(-1)?.dateHeure ?? "").map((conversation) => {
        const dernier = conversation.messages[conversation.messages.length - 1];
        const choisie = conversation.id === selection;
        return (
          <li key={conversation.id}>
            <button
              type="button"
              className={choisie ? "conversation conversation-active" : "conversation"}
              aria-current={choisie ? "true" : undefined}
              onClick={() => onChoisir(conversation.id)}
            >
              <span className="conversation-haut">
                <span className="conversation-sujet">{conversation.sujet}</span>
                {conversation.nonLus > 0 && (
                  <span className="badge" aria-label={`${conversation.nonLus} non lu`}>
                    {conversation.nonLus}
                  </span>
                )}
              </span>
              {(conversation.interlocuteur || conversation.dossier) && (
                <span className="conversation-meta">
                  {[conversation.interlocuteur, conversation.dossier && `Dossier ${conversation.dossier}`]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              )}
              {dernier && (
                <span className="conversation-extrait">
                  {dernier.auteur === "moi" ? "Vous : " : ""}
                  {dernier.texte || (dernier.pieceJointe && <><IconeTrombone className="icon icon-en-ligne" />{dernier.pieceJointe.nom}</>)}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
