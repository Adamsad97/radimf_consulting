/** Invitation facultative à créer un compte : par e-mail (seul moyen d'envoi de la plateforme), ou aucune. */
export type Invitation = "aucune" | "email";

export const aucuneInvitation: Invitation = "aucune";

/** Pas d'invitation sans adresse e-mail : on retombe sur « aucune ». */
export function invitationValide(invitation: Invitation, coordonnees: { email: string }): Invitation {
  return invitation === "email" && coordonnees.email.trim() === "" ? "aucune" : invitation;
}

/** « Une invitation à créer son compte lui sera envoyée par e-mail. » (ou rien). */
export const texteInvitation = (invitation: Invitation) => (invitation === "aucune" ? "" : " Une invitation à créer son compte lui sera envoyée par e-mail.");

/** Lecture depuis l'adresse de la page (paramètre « invitation »). */
export const invitationDepuis = (valeur: string | null): Invitation => (valeur === "email" ? valeur : "aucune");
