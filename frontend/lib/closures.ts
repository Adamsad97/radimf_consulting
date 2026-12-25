/** Fermeture exceptionnelle de l'agence, premier et dernier jours inclus : aucun créneau n'est proposé. Le motif reste entre membres du personnel. */
export type NewClosure = { firstDay: string; lastDay: string; reason: string };
/** `appointmentCount` : rendez-vous déjà pris, à déplacer. */
export type Closure = NewClosure & { id: string; appointmentCount: number };
