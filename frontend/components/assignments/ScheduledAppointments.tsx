import { describeSlot } from "@/lib/appointments";
import type { ScheduledAppointment } from "@/lib/assignments";

type Props = { title: string; appointments: ScheduledAppointment[]; agentName: string };

/** Rendez-vous fixés avec le nouvel agent, à communiquer aux bénéficiaires. */
export default function ScheduledAppointments({ title, appointments, agentName }: Props) {
  if (appointments.length === 0) return null;
  return (
    <div className="scheduled-appointments">
      <h3>{title}</h3>
      <ul>
        {appointments.map((appointment) => (
          <li key={appointment.id}>
            <strong>{appointment.beneficiaryName}</strong> : {describeSlot(appointment)}, avec {agentName}
          </li>
        ))}
      </ul>
    </div>
  );
}
