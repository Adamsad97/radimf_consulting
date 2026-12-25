"use client";

import { useState } from "react";
import FenetreNotification from "@/components/messagerie/FenetreNotification";
import FenetreNouvelleConversation, { type Destinataire } from "@/components/messagerie/FenetreNouvelleConversation";
import FilConversation from "@/components/messagerie/FilConversation";
import ListeConversations from "@/components/messagerie/ListeConversations";
import Message from "@/components/ui/Message";
import Vide from "@/components/ui/Vide";
import { formatFileSize } from "@/lib/accepted-documents";
import { maintenantFormate, type Conversation, type MessageConversation } from "@/lib/messagerie";

type Props = {
  conversationsInitiales: Conversation[];
  /**
   * Côté agent : pièces jointes, choix du destinataire d'une nouvelle
   * conversation et envoi de notifications.
   */
  agent?: boolean;
};

/**
 * Messagerie (bénéficiaire ou agent) : liste des conversations et fil.
 * Aucun envoi réel tant que le back-end n'est pas branché.
 */
export default function Messagerie({ conversationsInitiales, agent = false }: Props) {
  const [conversations, setConversations] = useState(conversationsInitiales);
  const [selection, setSelection] = useState<string | null>(null);
  const [nouvelle, setNouvelle] = useState(false);
  const [notification, setNotification] = useState(false);
  const [retour, setRetour] = useState<string | null>(null);
  const active = conversations.find((conversation) => conversation.id === selection) ?? null;

  function choisir(id: string) {
    setSelection(id);
    // Ouvrir une conversation marque ses messages comme lus.
    setConversations((liste) => liste.map((conversation) => (conversation.id === id ? { ...conversation, nonLus: 0 } : conversation)));
  }

  function ajouterMessage(id: string, texte: string, fichier?: File) {
    // TODO : envoyer le message (et la pièce jointe) via l'API ; le destinataire est notifié.
    const message: MessageConversation = {
      id: `m-${Date.now()}`,
      auteur: "moi",
      dateHeure: maintenantFormate(new Date()),
      texte,
      pieceJointe: fichier && {
        nom: fichier.name,
        taille: formatFileSize(fichier.size),
        // Bénéficiaire : le document part au dossier et n'est plus consultable (aucune adresse gardée).
        url: agent ? URL.createObjectURL(fichier) : "",
        confidentielle: !agent,
      },
    };
    if (fichier && !agent) {
      // TODO : l'API rattache le document au dossier (état « À vérifier ») et notifie l'agent.
      setRetour(`« ${fichier.name} » a bien été transmis à RADIMF. Vous le retrouverez dans Mes documents › Mes envois.`);
    }
    setConversations((liste) => liste.map((conversation) => (conversation.id === id ? { ...conversation, messages: [...conversation.messages, message] } : conversation)));
  }

  function creerConversation(sujet: string, texte: string, destinataire?: Destinataire) {
    const id = `conv-${Date.now()}`;
    const conversation: Conversation = {
      id,
      sujet,
      nonLus: 0,
      messages: [],
      interlocuteur: destinataire?.nom,
      dossier: destinataire?.dossier,
    };
    setConversations((liste) => [conversation, ...liste]);
    ajouterMessage(id, texte);
    setSelection(id);
    setNouvelle(false);
  }

  return (
    <>
      {retour && <Message type="succes">{retour}</Message>}
      <div className="booking-actions">
        <button type="button" className="btn" onClick={() => setNouvelle(true)}>
          Nouvelle conversation
        </button>
        {agent && (
          <button type="button" className="btn btn-outline" onClick={() => setNotification(true)}>
            Envoyer une notification
          </button>
        )}
      </div>

      <div className={active ? "messagerie messagerie-ouverte" : "messagerie"}>
        <ListeConversations conversations={conversations} selection={selection} onChoisir={choisir} />
        {active ? (
          <FilConversation
            conversation={active}
            pieceJointe={agent ? "libre" : "confidentielle"}
            onRetour={() => setSelection(null)}
            onEnvoyer={(texte, fichier) => ajouterMessage(active.id, texte, fichier)}
          />
        ) : (
          <div className="fil-vide">
            <Vide>Choisissez une conversation pour lire vos messages.</Vide>
          </div>
        )}
      </div>

      <FenetreNouvelleConversation
        ouvert={nouvelle}
        avecDestinataire={agent}
        onFermer={() => setNouvelle(false)}
        onCreer={creerConversation}
      />
      {agent && (
        <FenetreNotification
          ouvert={notification}
          onFermer={() => setNotification(false)}
          onEnvoyer={(resume) => {
            setRetour(resume);
            setNotification(false);
          }}
        />
      )}
    </>
  );
}
