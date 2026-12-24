export type MessageVariable =
  | 'prénom'
  | 'information'
  | 'date'
  | 'heure'
  | 'prestation'
  | 'pièce'
  | 'motif'
  | 'lien'
  | 'agence'
  | 'téléphone';
export type MessageTemplateKey =
  | 'appointment-confirmation'
  | 'appointment-reminder'
  | 'appointment-change'
  | 'appointment-cancellation'
  | 'document-request'
  | 'document-reminder'
  | 'document-refusal'
  | 'information'
  | 'invitation'
  | 'satisfaction-survey'
  | 'password-reset';

type MessageTemplateDefinition = {
  name: string;
  /** Quand le message part. */
  trigger: string;
  /** Informations utilisables, écrites entre accolades dans le texte : {prénom}. */
  variables: MessageVariable[];
  /** Sans elles, le message n'a pas de sens. */
  requiredVariables: MessageVariable[];
  subject: string;
  body: string;
};

/** Messages automatiques et leurs textes d'origine, tant que l'administrateur ne les a pas modifiés. */
export const MESSAGE_TEMPLATE_DEFINITIONS: Record<
  MessageTemplateKey,
  MessageTemplateDefinition
> = {
  'appointment-confirmation': {
    name: 'Confirmation de rendez-vous',
    trigger: "Dès qu'un rendez-vous est pris (en ligne ou par un agent).",
    variables: ['prénom', 'date', 'heure', 'prestation', 'agence', 'téléphone'],
    requiredVariables: ['date', 'heure'],
    subject: 'Votre rendez-vous du {date} est confirmé',
    body: "Bonjour {prénom},\n\nVotre rendez-vous « {prestation} » est confirmé le {date} à {heure}.\n\nVous pouvez le modifier ou l'annuler depuis votre espace, ou en appelant le {téléphone}.\n\nÀ bientôt,\nL'équipe {agence}",
  },
  'appointment-reminder': {
    name: 'Rappel la veille du rendez-vous',
    trigger: 'La veille du rendez-vous, à 10 h.',
    variables: ['prénom', 'date', 'heure', 'prestation', 'agence', 'téléphone'],
    requiredVariables: ['heure'],
    subject: 'Rappel : rendez-vous demain à {heure}',
    body: "Bonjour {prénom},\n\nNous vous rappelons votre rendez-vous « {prestation} » demain, {date} à {heure}.\n\nSi vous ne pouvez pas venir, prévenez-nous au {téléphone}.\n\nL'équipe {agence}",
  },
  'appointment-change': {
    name: 'Rendez-vous modifié',
    trigger: "Quand l'horaire d'un rendez-vous change.",
    variables: ['prénom', 'date', 'heure', 'prestation', 'agence', 'téléphone'],
    requiredVariables: ['date', 'heure'],
    subject: 'Votre rendez-vous a été modifié',
    body: "Bonjour {prénom},\n\nVotre rendez-vous « {prestation} » a été modifié. Nouveau créneau : {date} à {heure}.\n\nPour toute question : {téléphone}.\n\nL'équipe {agence}",
  },
  'appointment-cancellation': {
    name: 'Rendez-vous annulé',
    trigger: 'Quand un rendez-vous est annulé, en ligne ou par un agent.',
    variables: ['prénom', 'date', 'heure', 'prestation', 'agence', 'téléphone'],
    requiredVariables: ['date', 'heure'],
    subject: 'Votre rendez-vous du {date} est annulé',
    body: "Bonjour {prénom},\n\nVotre rendez-vous « {prestation} » du {date} à {heure} est annulé.\n\nPour en prendre un autre ou pour toute question : {téléphone}.\n\nL'équipe {agence}",
  },
  'document-request': {
    name: 'Pièce demandée',
    trigger: 'Quand un agent demande une ou plusieurs pièces.',
    variables: ['prénom', 'pièce', 'lien', 'agence', 'téléphone'],
    requiredVariables: ['pièce'],
    subject: 'Document à nous transmettre',
    body: "Bonjour {prénom},\n\nPour avancer dans votre dossier, nous avons besoin de : {pièce}.\n\nVous pouvez l'envoyer en ligne : {lien}\nou l'apporter directement à l'agence.\n\nL'équipe {agence} · {téléphone}",
  },
  'document-reminder': {
    name: "Relance d'une pièce demandée",
    trigger: "Quand une pièce n'est pas reçue après le délai de relance.",
    variables: ['prénom', 'pièce', 'lien', 'agence', 'téléphone'],
    requiredVariables: ['pièce'],
    subject: 'Document attendu : {pièce}',
    body: "Bonjour {prénom},\n\nPour avancer dans votre dossier, il nous manque : {pièce}.\n\nVous pouvez le déposer en ligne : {lien}\nou l'apporter directement à l'agence.\n\nL'équipe {agence} · {téléphone}",
  },
  'document-refusal': {
    name: 'Pièce refusée',
    trigger: 'Quand un agent refuse une pièce reçue.',
    variables: ['prénom', 'pièce', 'motif', 'lien', 'agence', 'téléphone'],
    requiredVariables: ['pièce', 'motif'],
    subject: 'Document à renvoyer : {pièce}',
    body: "Bonjour {prénom},\n\nLe document « {pièce} » n'a pas pu être accepté : {motif}.\n\nMerci de nous le renvoyer en ligne ({lien}) ou à l'agence.\n\nL'équipe {agence} · {téléphone}",
  },
  information: {
    name: 'Nouvelle information',
    trigger:
      "Nouveau message, document remis, compte rendu, changement d'agent, clôture d'un dossier, ou notification envoyée par un agent avec l'option e-mail.",
    variables: ['prénom', 'information', 'lien', 'agence', 'téléphone'],
    requiredVariables: ['information'],
    subject: 'Une information de {agence}',
    body: "Bonjour {prénom},\n\n{information}\n\nPour en savoir plus : {lien}\nou appelez-nous au {téléphone}.\n\nL'équipe {agence}",
  },
  invitation: {
    name: 'Invitation à créer son compte',
    trigger: "Quand un agent ou l'administrateur invite une personne.",
    variables: ['prénom', 'lien', 'agence', 'téléphone'],
    requiredVariables: ['lien'],
    subject: 'Créez votre espace {agence}',
    body: "Bonjour {prénom},\n\n{agence} vous invite à créer votre espace personnel pour suivre vos rendez-vous et vos démarches.\n\nChoisissez votre mot de passe ici : {lien}\nCe lien est valable 7 jours.\n\nL'équipe {agence} · {téléphone}",
  },
  'satisfaction-survey': {
    name: 'Questionnaire de satisfaction',
    trigger:
      "Le lendemain d'un rendez-vous effectué ou d'un atelier suivi (si l'envoi est activé dans Satisfaction).",
    variables: ['prénom', 'lien', 'agence'],
    requiredVariables: ['lien'],
    subject: 'Votre avis sur votre accompagnement',
    body: "Bonjour {prénom},\n\nMerci d'être venu(e) chez {agence}. Votre avis nous aide à améliorer notre accompagnement : une minute suffit.\n\nDonner mon avis : {lien}\n\nVotre réponse est anonyme.\n\nL'équipe {agence}",
  },
  'password-reset': {
    name: 'Mot de passe oublié',
    trigger: 'Quand une personne demande un nouveau mot de passe.',
    variables: ['prénom', 'lien', 'agence'],
    requiredVariables: ['lien'],
    subject: 'Nouveau mot de passe {agence}',
    body: "Bonjour {prénom},\n\nPour choisir un nouveau mot de passe, ouvrez ce lien : {lien}\nIl est valable 1 heure.\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez ce message : votre mot de passe reste inchangé.\n\nL'équipe {agence}",
  },
};

export const isMessageTemplateKey = (key: string): key is MessageTemplateKey =>
  Object.hasOwn(MESSAGE_TEMPLATE_DEFINITIONS, key);
