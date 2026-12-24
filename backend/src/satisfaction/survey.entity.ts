import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserAccount } from '../user-accounts/user-account.entity.js';
import type { SurveyAnswers } from './survey-questions.js';

export enum SurveySubject {
  Appointment = 'appointment',
  Workshop = 'workshop',
}

/** Questionnaire en attente de réponse. Supprimé dès que la personne répond : rien ne relie alors une réponse à son auteur. */
@Entity('survey_invitations')
export class SurveyInvitation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Empreinte du jeton contenu dans le lien envoyé par e-mail. */
  @Column({ name: 'token_hash', type: 'char', length: 64, unique: true })
  tokenHash: string;

  /** Absent pour un participant d'atelier sans fiche à l'agence. */
  @Column({ name: 'beneficiary_id', type: 'uuid', nullable: true })
  beneficiaryId: string | null;

  @ManyToOne(() => UserAccount, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'beneficiary_id' })
  beneficiary: UserAccount | null;

  @Column({ type: 'enum', enum: SurveySubject, enumName: 'survey_subject' })
  subject: SurveySubject;

  /** Prestation ou atelier évalué. */
  @Column({ type: 'varchar', length: 200 })
  label: string;

  @Column({ type: 'date' })
  day: string;

  @Column({ name: 'agent_name', type: 'varchar', length: 200, nullable: true })
  agentName: string | null;

  @Column({ name: 'sent_on', type: 'date' })
  sentOn: string;
}

/** Réponse anonyme : ni nom, ni lien vers la personne, et seulement le jour de la réponse. */
@Entity('survey_responses')
@Index('survey_responses_answered_on_index', ['answeredOn'])
export class SurveyResponse {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: SurveySubject, enumName: 'survey_subject' })
  subject: SurveySubject;

  @Column({ type: 'varchar', length: 200 })
  label: string;

  @Column({ name: 'agent_name', type: 'varchar', length: 200, nullable: true })
  agentName: string | null;

  @Column({ name: 'answered_on', type: 'date' })
  answeredOn: string;

  /** Réponse à chaque question, par identifiant de question. */
  @Column({ type: 'jsonb' })
  answers: SurveyAnswers;
}
