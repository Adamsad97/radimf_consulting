import type { ReactNode, Ref } from "react";

type Type = "succes" | "erreur" | "alerte" | "info";

const classes: Record<Type, string> = {
  succes: "notice",
  erreur: "form-error",
  alerte: "form-error notice-erreur",
  info: "hint",
};

type Props = {
  /**
   * succes : confirmation encadrée · erreur : texte rouge ·
   * alerte : erreur encadrée · info : texte d'information.
   */
  type: Type;
  ref?: Ref<HTMLParagraphElement>;
  children: ReactNode;
};

/** Message de confirmation, d'erreur ou d'information, annoncé aux lecteurs d'écran. */
export default function Message({ type, ref, children }: Props) {
  const urgent = type === "erreur" || type === "alerte";
  return (
    <p ref={ref} className={classes[type]} role={urgent ? "alert" : "status"}>
      {children}
    </p>
  );
}
