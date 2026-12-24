import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import {
  addDays,
  addMonths,
  getParisToday,
  getWeekdayIndex,
} from '../date-time/paris-time.js';

export const STATISTICS_PERIODS = ['month', 'quarter', 'year'] as const;
export type StatisticsPeriod = (typeof STATISTICS_PERIODS)[number];

/** Mois en cours, trois derniers mois ou année en cours, jusqu'à aujourd'hui. */
function getFirstDay(period: StatisticsPeriod, today: string): string {
  const firstDayOfMonth = `${today.slice(0, 7)}-01`;
  if (period === 'month') return firstDayOfMonth;
  return period === 'quarter'
    ? addMonths(firstDayOfMonth, -2)
    : `${today.slice(0, 4)}-01-01`;
}

/** Jour de l'agence où un moment tombe, à partir du premier jour demandé. */
const isSince = (column: string): string =>
  `(${column} AT TIME ZONE 'Europe/Paris')::date >= $1`;

const DOCUMENTS_TO_CHECK_COUNT = `
  (SELECT COUNT(*)::int FROM case_file_documents document
    JOIN case_files ON case_files.id = document.case_file_id
    WHERE document.status = 'received' AND requested_document_id IS NOT NULL AND closed_at IS NULL)`;
const WEEK_COUNT = 8;
const FAILED_EMAIL_PERIOD_IN_DAYS = 30;

/** Chiffres de l'activité pour l'administrateur, sans aucune donnée sur les bénéficiaires. */
@Injectable()
export class StatisticsService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /** Page « Statistiques » et rapport d'activité. */
  async getActivity(period: StatisticsPeriod) {
    const lastDay = getParisToday();
    const firstDay = getFirstDay(period, lastDay);
    const [counts] = await this.dataSource.query<[Record<string, number>]>(
      `SELECT
        (SELECT COUNT(*)::int FROM appointments WHERE status = 'completed' AND day BETWEEN $1 AND $2) AS "completedAppointmentCount",
        (SELECT COUNT(*)::int FROM appointments WHERE status = 'absent' AND day BETWEEN $1 AND $2) AS "absentAppointmentCount",
        (SELECT COUNT(*)::int FROM appointments WHERE status = 'confirmed' AND day >= $2) AS "upcomingAppointmentCount",
        (SELECT COUNT(*)::int FROM user_accounts WHERE role = 'beneficiary' AND ${isSince('created_at')}) AS "newBeneficiaryCount",
        (SELECT COUNT(*)::int FROM user_accounts
          WHERE role = 'beneficiary' AND status = 'invited' AND anonymized_at IS NULL AND ${isSince('created_at')}) AS "newBeneficiaryWithoutAccountCount",
        (SELECT COUNT(*)::int FROM case_files WHERE ${isSince('opened_at')}) AS "openedCaseFileCount",
        (SELECT COUNT(*)::int FROM case_files WHERE ${isSince('closed_at')}) AS "closedCaseFileCount",
        ${DOCUMENTS_TO_CHECK_COUNT} AS "documentToCheckCount",
        (SELECT COUNT(*)::int FROM conversation_messages WHERE NOT is_from_staff AND ${isSince('sent_at')}) AS "receivedMessageCount"`,
      [firstDay, lastDay],
    );
    // Délai entre le premier message sans réponse et la réponse : les messages suivants n'allongent ni ne raccourcissent l'attente.
    const [{ averageResponseTimeInHours }] = await this.dataSource.query<
      [{ averageResponseTimeInHours: number | null }]
    >(
      `SELECT (AVG(EXTRACT(EPOCH FROM response.sent_at - message.sent_at)) / 3600)::float AS "averageResponseTimeInHours"
       FROM (SELECT *, LAG(is_from_staff, 1, TRUE) OVER (PARTITION BY conversation_id ORDER BY sent_at, id) AS is_first
         FROM conversation_messages) message
       CROSS JOIN LATERAL (SELECT sent_at FROM conversation_messages
         WHERE conversation_id = message.conversation_id AND is_from_staff AND sent_at > message.sent_at
         ORDER BY sent_at LIMIT 1) response
       WHERE NOT message.is_from_staff AND message.is_first AND ${isSince('message.sent_at')}`,
      [firstDay],
    );
    const openCaseFilesByType = await this.dataSource.query<
      { title: string; count: number }[]
    >(
      `SELECT title, COUNT(*)::int AS count FROM case_files WHERE closed_at IS NULL GROUP BY title ORDER BY count DESC, title`,
    );
    const agents = await this.dataSource.query<
      {
        id: string;
        firstName: string;
        lastName: string;
        status: string;
        beneficiaryCount: number;
        completedAppointmentCount: number;
        openCaseFileCount: number;
      }[]
    >(
      `SELECT id, first_name AS "firstName", last_name AS "lastName", status,
        (SELECT COUNT(*)::int FROM user_accounts WHERE referent_agent_id = agent.id) AS "beneficiaryCount",
        (SELECT COUNT(*)::int FROM appointments
          WHERE agent_id = agent.id AND status = 'completed' AND day BETWEEN $1 AND $2) AS "completedAppointmentCount",
        (SELECT COUNT(*)::int FROM case_files WHERE agent_id = agent.id AND closed_at IS NULL) AS "openCaseFileCount"
       FROM user_accounts agent WHERE role = 'agent'
       ORDER BY first_name COLLATE "fr-x-icu", last_name COLLATE "fr-x-icu"`,
      [firstDay, lastDay],
    );
    return {
      firstDay,
      lastDay,
      ...counts,
      averageResponseTimeInHours,
      openCaseFilesByType,
      agents,
    };
  }

  /** Tableau de bord : situation du jour et points à traiter. */
  async getOverview() {
    const today = getParisToday();
    const monday = addDays(today, -getWeekdayIndex(today));
    const [counts] = await this.dataSource.query<[Record<string, number>]>(
      `SELECT
        COUNT(*) FILTER (WHERE role = 'beneficiary' AND status <> 'invited')::int AS "beneficiaryWithAccountCount",
        COUNT(*) FILTER (WHERE role = 'beneficiary' AND status = 'invited')::int AS "beneficiaryWithoutAccountCount",
        COUNT(*) FILTER (WHERE role = 'beneficiary' AND ${isSince('created_at')})::int AS "newBeneficiaryThisWeekCount",
        COUNT(*) FILTER (WHERE role = 'beneficiary' AND referent_agent_id IS NULL)::int AS "unassignedBeneficiaryCount",
        COUNT(*) FILTER (WHERE role = 'agent' AND status = 'active')::int AS "activeAgentCount",
        COUNT(*) FILTER (WHERE role = 'agent' AND status = 'suspended')::int AS "suspendedAgentCount",
        COUNT(*) FILTER (WHERE role = 'agent' AND status = 'deactivated')::int AS "deactivatedAgentCount",
        COUNT(*) FILTER (WHERE role = 'administrator' AND status = 'active')::int AS "administratorCount",
        ${DOCUMENTS_TO_CHECK_COUNT} AS "documentToCheckCount",
        (SELECT COUNT(*)::int FROM sent_emails
          WHERE status = 'failed' AND last_attempt_at > now() - make_interval(days => $2)) AS "failedEmailCount"
       FROM user_accounts WHERE anonymized_at IS NULL`,
      [monday, FAILED_EMAIL_PERIOD_IN_DAYS],
    );
    const weeklyAppointments = await this.dataSource.query<
      { monday: string; count: number }[]
    >(
      `SELECT to_char(week, 'YYYY-MM-DD') AS monday, COUNT(appointment.id)::int AS count
       FROM generate_series($1::date - 7 * ($2::int - 1), $1::date, interval '7 days') week
       LEFT JOIN appointments appointment ON status <> 'cancelled' AND day >= week::date AND day < week::date + 7
       GROUP BY week ORDER BY week`,
      [monday, WEEK_COUNT],
    );
    const deactivatedAgentsStillInCharge = await this.dataSource.query<
      {
        id: string;
        firstName: string;
        lastName: string;
        beneficiaryCount: number;
        openCaseFileCount: number;
      }[]
    >(
      `SELECT * FROM (SELECT id, first_name AS "firstName", last_name AS "lastName",
          (SELECT COUNT(*)::int FROM user_accounts WHERE referent_agent_id = agent.id) AS "beneficiaryCount",
          (SELECT COUNT(*)::int FROM case_files WHERE agent_id = agent.id AND closed_at IS NULL) AS "openCaseFileCount"
        FROM user_accounts agent WHERE role = 'agent' AND status = 'deactivated') workload
       WHERE "beneficiaryCount" > 0 OR "openCaseFileCount" > 0`,
    );
    const suspendedAgents = await this.dataSource.query<
      {
        id: string;
        firstName: string;
        lastName: string;
        reason: string;
        suspendedAt: Date;
        substituteFirstName: string | null;
        substituteLastName: string | null;
      }[]
    >(
      `SELECT agent.id, agent.first_name AS "firstName", agent.last_name AS "lastName", agent.suspension_reason AS reason,
        agent.suspended_at AS "suspendedAt", substitute.first_name AS "substituteFirstName", substitute.last_name AS "substituteLastName"
       FROM user_accounts agent LEFT JOIN user_accounts substitute ON substitute.id = agent.substitute_account_id
       WHERE agent.role = 'agent' AND agent.status = 'suspended' ORDER BY agent.suspended_at`,
    );
    const closuresWithAppointments = await this.dataSource.query<
      {
        id: string;
        reason: string;
        firstDay: string;
        lastDay: string;
        appointmentCount: number;
      }[]
    >(
      `SELECT closure.id, reason, to_char(first_day, 'YYYY-MM-DD') AS "firstDay", to_char(last_day, 'YYYY-MM-DD') AS "lastDay",
        COUNT(*)::int AS "appointmentCount"
       FROM closures closure JOIN appointments ON day BETWEEN first_day AND last_day AND day >= $1 AND status = 'confirmed'
       GROUP BY closure.id ORDER BY first_day`,
      [today],
    );
    return {
      ...counts,
      weeklyAppointments,
      deactivatedAgentsStillInCharge,
      suspendedAgents,
      closuresWithAppointments,
    };
  }
}
