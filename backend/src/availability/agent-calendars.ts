import { getWeekdayIndex } from '../date-time/paris-time.js';
import {
  doPeriodsOverlap,
  intersectPeriods,
  isWithinPeriods,
  splitIntoAppointments,
  type Slot,
  type TimePeriod,
  type WeekDay,
} from './time-periods.js';

export type BusyPeriod = TimePeriod & { agentId: string; day: string };
type AgentCalendarsData = {
  openingDays: WeekDay[];
  /** Semaine type de chaque agent qui en a enregistré une. */
  workWeeks: Map<string, WeekDay[]>;
  closures: { firstDay: string; lastDay: string }[];
  absences: { agentId: string; firstDay: string; lastDay: string }[];
  blockedSlots: BusyPeriod[];
  appointments: BusyPeriod[];
};

const isDayWithin = (
  day: string,
  { firstDay, lastDay }: { firstDay: string; lastDay: string },
) => firstDay <= day && day <= lastDay;
const getPeriods = (days: WeekDay[], day: string): TimePeriod[] =>
  days[getWeekdayIndex(day)].periods;

/** Disponibilités de plusieurs agents, chargées une fois pour toute une période. */
export class AgentCalendars {
  constructor(private readonly data: AgentCalendarsData) {}

  /** Horaires de travail, moins les blocages et les rendez-vous. */
  isFree(agentId: string, day: string, period: TimePeriod): boolean {
    return (
      isWithinPeriods(period, this.getWorkPeriods(agentId, day)) &&
      !this.isBusy(agentId, day, period)
    );
  }

  /** Créneaux de la journée, libres ou déjà pris. En ligne, seuls ceux des horaires d'ouverture de l'agence sont proposés. */
  getSlots(
    agentId: string,
    day: string,
    durationInMinutes: number,
    isOnline: boolean,
  ): Slot[] {
    const workPeriods = this.getWorkPeriods(agentId, day);
    const periods = isOnline
      ? intersectPeriods(workPeriods, getPeriods(this.data.openingDays, day))
      : workPeriods;
    return splitIntoAppointments(periods, durationInMinutes).map((period) => ({
      startTime: period.startTime,
      isAvailable: !this.isBusy(agentId, day, period),
    }));
  }

  countAppointments(agentId: string, day: string): number {
    return this.data.appointments.filter(
      (appointment) =>
        appointment.agentId === agentId && appointment.day === day,
    ).length;
  }

  private getWorkPeriods(agentId: string, day: string): TimePeriod[] {
    const isAway =
      this.data.closures.some((closure) => isDayWithin(day, closure)) ||
      this.data.absences.some(
        (absence) => absence.agentId === agentId && isDayWithin(day, absence),
      );
    return isAway
      ? []
      : getPeriods(
          this.data.workWeeks.get(agentId) ?? this.data.openingDays,
          day,
        );
  }

  private isBusy(agentId: string, day: string, period: TimePeriod): boolean {
    return [...this.data.blockedSlots, ...this.data.appointments].some(
      (busyPeriod) =>
        busyPeriod.agentId === agentId &&
        busyPeriod.day === day &&
        doPeriodsOverlap(busyPeriod, period),
    );
  }
}
