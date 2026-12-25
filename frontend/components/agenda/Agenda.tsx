"use client";

import { useEffect, useId, useState } from "react";
import { fetchAgendaWeek, type AgendaWeek } from "@/app/actions/appointments";
import AppointmentDialog from "@/components/agenda/AppointmentDialog";
import WeekGrid from "@/components/agenda/WeekGrid";
import WeekHeader from "@/components/agenda/WeekHeader";
import Champ from "@/components/ui/Champ";
import Message from "@/components/ui/Message";
import type { Agent, Appointment } from "@/lib/appointments";
import { getMonday, getToday, getWeekDays, shiftDay } from "@/lib/calendar";
import { getFullName } from "@/lib/person";

type Props = {
  viewerId: string;
  isAdministrator: boolean;
  /** Agents dont la personne connectée peut ouvrir l'agenda ; vide : seulement le sien. */
  agents: Agent[];
  /** Agents à qui un rendez-vous peut être confié. */
  activeAgents: Agent[];
  canReassign: boolean;
  /** Jours d'ouverture de l'agence, du lundi au dimanche. */
  openingDays: boolean[];
  cancellationReasons: string[];
  initialAppointment: Appointment | null;
};

/** Agenda d'un agent : semaine lue dans l'API et gestion des rendez-vous. */
export default function Agenda({ viewerId, isAdministrator, agents, activeAgents, canReassign, openingDays, cancellationReasons, initialAppointment }: Props) {
  const agentFieldId = useId();
  const [today] = useState(getToday);
  const [agentId, setAgentId] = useState(() =>
    agents.find(({ id }) => id === initialAppointment?.agent.id)?.id ?? (isAdministrator ? agents[0].id : viewerId));
  const [monday, setMonday] = useState(getMonday(initialAppointment?.day ?? today));
  const [openedAppointment, setOpenedAppointment] = useState(initialAppointment);
  const [successText, setSuccessText] = useState<string | null>(null);
  const [week, setWeek] = useState<{ key: string; content: AgendaWeek } | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Change après chaque action : la semaine est alors relue. */
  const [readCount, setReadCount] = useState(0);
  const weekKey = `${agentId} ${monday}`;
  const isOwnAgenda = agentId === viewerId;
  const content = week?.key === weekKey ? week.content : null;

  // Relancée aussi au retour sur la page : un rendez-vous a pu être programmé entre-temps.
  useEffect(() => {
    let isOutdated = false;
    fetchAgendaWeek(agentId, isOwnAgenda, monday, shiftDay(monday, 6)).then((result) => {
      if (isOutdated) return;
      setError(result.error);
      if (result.error === null) setWeek({ key: weekKey, content: result.data });
    });
    return () => { isOutdated = true; };
  }, [agentId, isOwnAgenda, monday, weekKey, readCount]);

  /** Enregistre un changement : la fenêtre se ferme s'il est accepté, et affiche l'erreur sinon. */
  async function change(action: () => Promise<string | null>, text: string): Promise<string | null> {
    const actionError = await action();
    setReadCount((count) => count + 1);
    if (actionError === null) {
      setSuccessText(text);
      setOpenedAppointment(null);
    }
    return actionError;
  }

  // L'agent connecté se retrouve en premier, sous le nom « Vous ».
  const sortedAgents = [...agents].sort((first, second) => Number(second.id === viewerId) - Number(first.id === viewerId));

  return (
    <>
      {agents.length > 0 && (
        <Champ id={agentFieldId} label="Agenda de l'agent">
          <select id={agentFieldId} value={agentId} onChange={(event) => setAgentId(event.target.value)}>
            {sortedAgents.map((agent) => <option key={agent.id} value={agent.id}>{agent.id === viewerId ? "Vous" : getFullName(agent)}</option>)}
          </select>
        </Champ>
      )}
      {successText && <Message type="succes">{successText}</Message>}
      <WeekHeader monday={monday} appointmentCount={content && content.appointments.filter(({ status }) => status !== "cancelled").length}
        hasAgentLinks={!isAdministrator} onChange={setMonday} currentMonday={getMonday(today)} />
      {error && <Message type="alerte">{error}</Message>}
      <WeekGrid today={today} appointments={content?.appointments ?? null} onOpen={setOpenedAppointment}
        days={getWeekDays(monday).filter((day, index) => openingDays[index] || content?.workDays[index].isOpen
          || content?.appointments.some((appointment) => appointment.day === day && appointment.status !== "cancelled"))} />
      <AppointmentDialog appointment={openedAppointment} viewerId={viewerId} activeAgents={activeAgents} canReassign={canReassign}
        cancellationReasons={cancellationReasons} onChange={change} onClose={() => setOpenedAppointment(null)} />
    </>
  );
}
