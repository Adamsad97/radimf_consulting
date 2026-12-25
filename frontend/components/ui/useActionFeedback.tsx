"use client";

import { useState } from "react";
import Message from "@/components/ui/Message";

/** Résultat de la dernière action, affiché avec `{feedback.message}`. */
export function useActionFeedback() {
  const [feedback, setFeedback] = useState<{ isError: boolean; text: string } | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const showSuccess = (text: string) => setFeedback({ isError: false, text });
  const showError = (text: string) => setFeedback({ isError: true, text });
  return {
    showSuccess,
    showError,
    /** Vrai pendant l'action : le bouton se désactive, pour ne pas la lancer deux fois. */
    isRunning,
    /** Lance une action qui renvoie un message d'erreur, ou null. Vrai si elle a réussi. */
    run: async (action: () => Promise<string | null>, successText: string) => {
      setIsRunning(true);
      const error = await action();
      setIsRunning(false);
      if (error === null) showSuccess(successText);
      else showError(error);
      return error === null;
    },
    message: feedback && <Message type={feedback.isError ? "alerte" : "succes"}>{feedback.text}</Message>,
  };
}

export type ActionFeedback = ReturnType<typeof useActionFeedback>;
