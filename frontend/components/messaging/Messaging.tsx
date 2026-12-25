"use client";

import { useState } from "react";
import { fetchConversations, openConversation, sendMessage } from "@/app/actions/conversations";
import ConversationList from "@/components/messaging/ConversationList";
import ConversationThread from "@/components/messaging/ConversationThread";
import MessageComposer from "@/components/messaging/MessageComposer";
import NewConversationDialog from "@/components/messaging/NewConversationDialog";
import NotificationDialog from "@/components/messaging/NotificationDialog";
import Message from "@/components/ui/Message";
import Pagination from "@/components/ui/Pagination";
import { useActionFeedback } from "@/components/ui/useActionFeedback";
import { useApiSearch } from "@/components/ui/useApiSearch";
import Vide from "@/components/ui/Vide";
import type { AcceptedDocuments } from "@/lib/accepted-documents";
import { CONVERSATIONS_PER_PAGE, type CaseFileChoice, type Conversation } from "@/lib/conversations";

type Props = {
  rules: AcceptedDocuments;
  /** Démarches en cours du bénéficiaire connecté ; absent pour un agent, qui choisit ses destinataires et envoie aussi des notifications. */
  myCaseFiles?: CaseFileChoice[];
};

const initialFilters = { search: "", page: 1 };

/** Messagerie d'un bénéficiaire ou d'un agent : liste des conversations et fil. */
export default function Messaging({ rules, myCaseFiles }: Props) {
  const { filters, change, page, error, reload } = useApiSearch(fetchConversations, initialFilters);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [openedDialog, setOpenedDialog] = useState<"conversation" | "notification" | null>(null);
  const feedback = useActionFeedback();
  const isStaff = !myCaseFiles;
  // Une autre conversation a pu être choisie pendant la lecture de celle-ci.
  const shownConversation = conversation?.id === selectedId ? conversation : null;

  async function open(conversationId: string) {
    setSelectedId(conversationId);
    const result = await openConversation(conversationId);
    if (result.error === null) setConversation(result.data);
    else {
      setSelectedId(null);
      feedback.showError(result.error);
    }
    reload();
  }

  async function send({ id }: Conversation, form: FormData, fileName?: string) {
    const sendError = await sendMessage(id, form);
    if (sendError !== null) return sendError;
    if (fileName && !isStaff) feedback.showSuccess(`« ${fileName} » a bien été transmis à RADIMF. Vous le retrouverez dans Mes documents › Mes envois.`);
    await open(id);
    return null;
  }

  /** Le document va au dossier de la conversation, s'il est encore en cours ; sans dossier, à une démarche choisie. */
  const getReceivingCaseFiles = ({ caseFile }: Conversation) => myCaseFiles?.filter(({ id }) => !caseFile || id === caseFile.id);

  return (
    <>
      {feedback.message}
      <div className="booking-actions">
        <button type="button" className="btn" onClick={() => setOpenedDialog("conversation")}>
          Nouvelle conversation
        </button>
        {isStaff && (
          <button type="button" className="btn btn-outline" onClick={() => setOpenedDialog("notification")}>
            Envoyer une notification
          </button>
        )}
      </div>

      {error && <Message type="alerte">{error}</Message>}
      {!page && !error && <Message type="info">Chargement de vos conversations…</Message>}
      {page && (page.totalCount > 0 ? (
        <div className={selectedId ? "messaging messaging-open" : "messaging"}>
          <div className="conversation-column">
            <ConversationList conversations={page.conversations} selectedId={selectedId} isStaff={isStaff} onSelect={open} />
            <Pagination compacte page={filters.page} parPage={CONVERSATIONS_PER_PAGE} total={page.totalCount} libelle="conversations"
              onPage={(newPage) => change({ page: newPage })} />
          </div>
          {shownConversation ? (
            <ConversationThread conversation={shownConversation} messagingPath={isStaff ? "/espace-pro/messagerie" : "/espace-beneficiaire/messagerie"} onBack={() => setSelectedId(null)}>
              <MessageComposer key={shownConversation.id} rules={rules} receivingCaseFiles={getReceivingCaseFiles(shownConversation)}
                onSend={(form, fileName) => send(shownConversation, form, fileName)} />
            </ConversationThread>
          ) : (
            <div className="thread-empty">
              <Vide>{selectedId ? "Ouverture de la conversation…" : "Choisissez une conversation pour lire vos messages."}</Vide>
            </div>
          )}
        </div>
      ) : <Vide>Aucune conversation pour le moment.</Vide>)}

      <NewConversationDialog isOpen={openedDialog === "conversation"} myCaseFiles={myCaseFiles} onClose={() => setOpenedDialog(null)}
        onStarted={(conversationId) => { setOpenedDialog(null); change({ page: 1 }); void open(conversationId); }} />
      {isStaff && (
        <NotificationDialog isOpen={openedDialog === "notification"} onClose={() => setOpenedDialog(null)}
          onSent={(summary) => { feedback.showSuccess(summary); setOpenedDialog(null); }} />
      )}
    </>
  );
}
