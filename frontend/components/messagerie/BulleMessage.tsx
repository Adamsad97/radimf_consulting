import IconeTelechargement from "@/components/icones/IconeTelechargement";
import BoutonApercu from "@/components/ui/BoutonApercu";
import type { MessageConversation } from "@/lib/messagerie";
import IconeTrombone from "@/components/icones/IconeTrombone";

/** Un message : à droite pour la personne connectée, à gauche pour son interlocuteur. */
export default function BulleMessage({
  message,
  interlocuteur = "RADIMF",
}: {
  message: MessageConversation;
  /** Nom affiché pour les messages de l'interlocuteur. */
  interlocuteur?: string;
}) {
  const moi = message.auteur === "moi";
  return (
    <li className={moi ? "bulle bulle-moi" : "bulle"}>
      <span className="bulle-auteur">
        {moi ? "Vous" : interlocuteur} · {message.dateHeure}
      </span>
      {message.texte && <p className="bulle-texte">{message.texte}</p>}
      {message.pieceJointe?.confidentielle && (
        <span className="bulle-piece bulle-piece-transmise">
          <IconeTrombone className="icon icon-en-ligne" />Document transmis : {message.pieceJointe.nom} · reçu par RADIMF
        </span>
      )}
      {message.pieceJointe && !message.pieceJointe.confidentielle && (
        <span className="bulle-pieces">
          <a href={message.pieceJointe.url} download className="file-action bulle-piece" aria-label={`Télécharger ${message.pieceJointe.nom}`}>
            <IconeTelechargement />
            {message.pieceJointe.nom} ({message.pieceJointe.taille})
          </a>
          <BoutonApercu nom={message.pieceJointe.nom} url={message.pieceJointe.url} />
        </span>
      )}
    </li>
  );
}
