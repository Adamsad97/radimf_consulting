import type { UserAccount } from '../user-accounts/user-account.entity.js';

type EmailContent = { subject: string; text: string };

export const createSignInCodeEmail = (
  { firstName }: UserAccount,
  code: string,
  lifetimeInMinutes: number,
): EmailContent => ({
  subject: 'Votre code de connexion RADIMF',
  text: `Bonjour ${firstName},

Votre code de connexion est : ${code}

Il est valable ${lifetimeInMinutes} minutes et ne sert qu'une fois. Ne le communiquez à personne, même à l'équipe RADIMF.

Si vous n'avez pas essayé de vous connecter, changez votre mot de passe.

L'équipe RADIMF`,
});

export const createUploadCodeEmail = (
  { firstName }: UserAccount,
  code: string,
  lifetimeInMinutes: number,
): EmailContent => ({
  subject: 'Votre code pour envoyer vos documents à RADIMF',
  text: `Bonjour ${firstName},

Votre code est : ${code}

Il est valable ${lifetimeInMinutes} minutes et ne sert qu'une fois. Ne le communiquez à personne, même à l'équipe RADIMF.

Si vous n'avez rien demandé, vous pouvez ignorer ce message.

L'équipe RADIMF`,
});

/** L'invitation du personnel contient son identifiant : elle n'utilise pas le message réglable, destiné aux bénéficiaires. */
export const createStaffInvitationEmail = (
  { firstName, staffCode }: UserAccount,
  link: string,
): EmailContent => ({
  subject: 'Votre compte professionnel RADIMF',
  text: `Bonjour ${firstName},

Votre compte professionnel RADIMF est prêt. Votre identifiant de connexion est : ${staffCode}
Gardez-le : il vous sera demandé à chaque connexion.

Choisissez votre mot de passe ici : ${link}
Ce lien est valable 7 jours et ne sert qu'une fois.

L'équipe RADIMF`,
});

export const createStaffCodeReminderEmail = ({
  firstName,
  staffCode,
}: UserAccount): EmailContent => ({
  subject: 'Votre identifiant de connexion RADIMF',
  text: `Bonjour ${firstName},

Votre identifiant de connexion est : ${staffCode}

Si vous n'avez rien demandé, vous pouvez ignorer ce message.

L'équipe RADIMF`,
});
