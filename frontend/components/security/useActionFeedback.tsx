"use client";

import { useState } from "react";
import Message from "@/components/ui/Message";

/** Lance une action de la page Sécurité (message d'erreur, ou null) et affiche son résultat : `{feedback.message}`. */
export function useActionFeedback() {
  const [feedback, setFeedback] = useState<{ isError: boolean; text: string } | null>(null);
  return {
    run: async (action: () => Promise<string | null>, successText: string) => {
      const error = await action();
      setFeedback({ isError: error !== null, text: error ?? successText });
      return error === null;
    },
    message: feedback && <Message type={feedback.isError ? "alerte" : "succes"}>{feedback.text}</Message>,
  };
}
