import Link from "next/link";
import DocumentButton from "@/components/documents/DocumentButton";
import IconeTelechargement from "@/components/icones/IconeTelechargement";
import IconeTrombone from "@/components/icones/IconeTrombone";
import { formatFileSize, isPreviewable } from "@/lib/accepted-documents";
import type { ConversationMessage } from "@/lib/conversations";
import { formatDateTime } from "@/lib/format-date-time";

type Props = {
  message: ConversationMessage;
  /** Adresse des messages de la conversation : « …/messages ». */
  messagesPath: string;
};

/** Un message : à droite s'il vient de son côté, à gauche sinon. */
export default function MessageBubble({ message, messagesPath }: Props) {
  const { id, isMine, authorName, text, sentAt, attachment } = message;
  const url = `${messagesPath}/${id}`;
  return (
    <li className={isMine ? "message-bubble message-bubble-mine" : "message-bubble"}>
      <span className="message-author">
        {authorName ?? (isMine ? "Vous" : "RADIMF")} · {formatDateTime(sentAt)}
      </span>
      {text && <p className="message-text">{text}</p>}
      {attachment && !attachment.isDownloadable && (
        <span className="message-attachment message-attachment-sent">
          <IconeTrombone className="icon icon-en-ligne" />Document transmis : {attachment.name}{" "}
          {attachment.caseFileId ? <Link href={`/espace-pro/dossiers/${attachment.caseFileId}`}>Ouvrir le dossier</Link> : "· reçu par RADIMF"}
        </span>
      )}
      {attachment?.isDownloadable && (
        <span className="message-attachments">
          <a href={url} download className="file-action message-attachment" aria-label={`Télécharger ${attachment.name}`}>
            <IconeTelechargement />
            {attachment.name} ({formatFileSize(attachment.sizeInBytes)})
          </a>
          {isPreviewable(attachment.mediaType) && <DocumentButton name={attachment.name} url={url} mediaType={attachment.mediaType} />}
        </span>
      )}
    </li>
  );
}
