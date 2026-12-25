import Agenda from "@/components/agenda/Agenda";
import ApiFailureMessage from "@/components/ui/ApiFailureMessage";
import Message from "@/components/ui/Message";
import { callApi } from "@/lib/api-client";
import type { Agent, Appointment } from "@/lib/appointments";
import type { WeekDay } from "@/lib/availability";
import { fetchCurrentAccount } from "@/lib/session";
import type { StaffAccount } from "@/lib/staff-accounts";

type Props = {
  /** Rendez-vous dont la fiche s'ouvre d'emblée (`?rdv=…` : tableau de bord, notifications). */
  openedAppointmentId?: Promise<string | undefined>;
};

/** Agenda selon la personne connectée : le sien pour un agent, celui d'un agent au choix pour un administrateur. À placer dans <Suspense>. */
export default async function AgendaContent({ openedAppointmentId }: Props) {
  const appointmentId = await openedAppointmentId;
  const account = await fetchCurrentAccount();
  if (!account.isSuccess) return <ApiFailureMessage failure={account} signInPath="/connexion-pro" />;
  const { id, role, agentPermissions } = account.data;
  const isAdministrator = role === "administrator";
  const canManageOtherAgendas = isAdministrator || agentPermissions.includes("manage_other_agendas");

  const [settings, reasons, activeAgents, staffAccounts, openedAppointment] = await Promise.all([
    callApi<{ openingHours: { days: WeekDay[] } }>("GET", "/public-settings"),
    callApi<{ value: { reasons: string[] } }>("GET", "/settings/appointment-cancellation-reasons"),
    callApi<Agent[]>("GET", "/appointments/agents"),
    isAdministrator ? callApi<StaffAccount[]>("GET", "/staff-accounts") : null,
    appointmentId ? callApi<Appointment>("GET", `/appointments/${encodeURIComponent(appointmentId)}`) : null,
  ]);
  for (const result of [settings, reasons, activeAgents, staffAccounts])
    if (result && !result.isSuccess) return <ApiFailureMessage failure={result} signInPath="/connexion-pro" />;
  if (!settings.isSuccess || !reasons.isSuccess || !activeAgents.isSuccess) return null;

  // L'administrateur voit aussi l'agenda d'un agent suspendu, pour déplacer ou annuler ses rendez-vous.
  const agents = staffAccounts?.isSuccess
    ? staffAccounts.data.filter((staffAccount) => staffAccount.role === "agent" && ["active", "suspended"].includes(staffAccount.status))
    : canManageOtherAgendas ? activeAgents.data : [];
  if (isAdministrator && agents.length === 0) return <Message type="info">Aucun agent pour l&apos;instant.</Message>;

  return (
    <>
      {openedAppointment?.isSuccess === false && <Message type="alerte">Ce rendez-vous n&apos;est plus accessible : il a pu être confié à un autre agent.</Message>}
      <Agenda key={appointmentId} viewerId={id} isAdministrator={isAdministrator} agents={agents} activeAgents={activeAgents.data}
        canReassign={isAdministrator || agentPermissions.includes("reassign_appointments")}
        openingDays={settings.data.openingHours.days.map(({ isOpen }) => isOpen)} cancellationReasons={reasons.data.value.reasons}
        initialAppointment={openedAppointment?.isSuccess ? openedAppointment.data : null} />
    </>
  );
}
