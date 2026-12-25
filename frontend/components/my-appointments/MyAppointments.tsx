"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import MyAppointmentCard from "@/components/my-appointments/MyAppointmentCard";
import MyAppointmentDialog, { type MyAppointmentAction } from "@/components/my-appointments/MyAppointmentDialog";
import Message from "@/components/ui/Message";
import Pagination from "@/components/ui/Pagination";
import { useListe } from "@/components/ui/useListe";
import Vide from "@/components/ui/Vide";
import { isTooLateToChange, type MyAppointment } from "@/lib/appointments";

const PAGE_SIZE = 5;

type Props = {
  upcomingAppointments: MyAppointment[];
  pastAppointments: MyAppointment[];
  /** Délai pour modifier ou annuler en ligne, réglé par l'administrateur. */
  changeDeadlineInHours: number;
  agencyPhoneNumber: string;
};

/** Rendez-vous du bénéficiaire : à venir, historique, modification, annulation. */
export default function MyAppointments({ upcomingAppointments, pastAppointments, changeDeadlineInHours, agencyPhoneNumber }: Props) {
  const [opened, setOpened] = useState<{ appointment: MyAppointment; action: MyAppointmentAction } | null>(null);
  const [feedback, setFeedback] = useState<{ isError: boolean; text: string } | null>(null);
  const feedbackRef = useRef<HTMLParagraphElement>(null);
  const history = useListe(pastAppointments, { parPage: PAGE_SIZE });

  // Le message peut apparaître hors de l'écran : on le fait défiler jusqu'à lui.
  useEffect(() => {
    if (feedback) feedbackRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [feedback]);

  function open(appointment: MyAppointment, action: MyAppointmentAction) {
    if (isTooLateToChange(appointment, changeDeadlineInHours)) {
      return setFeedback({
        isError: true,
        text: `Ce rendez-vous a lieu dans moins de ${changeDeadlineInHours} h : il ne peut plus être modifié ni annulé en ligne. Contactez RADIMF au ${agencyPhoneNumber}.`,
      });
    }
    setFeedback(null);
    setOpened({ appointment, action });
  }

  return (
    <>
      {feedback && <Message type={feedback.isError ? "alerte" : "succes"} ref={feedbackRef}>{feedback.text}</Message>}

      <h3>À venir</h3>
      {upcomingAppointments.length > 0 ? (
        <ul className="my-appointments">
          {upcomingAppointments.map((appointment) => (
            <MyAppointmentCard key={appointment.id} appointment={appointment} onOpen={(action) => open(appointment, action)} />
          ))}
        </ul>
      ) : (
        <Vide>Vous n&apos;avez aucun rendez-vous à venir.</Vide>
      )}

      <h3>Historique</h3>
      {pastAppointments.length > 0 ? (
        <ul key={history.cle} className="my-appointments liste-paginee">
          {history.visibles.map((appointment) => <MyAppointmentCard key={appointment.id} appointment={appointment} />)}
        </ul>
      ) : (
        <Vide>Aucun rendez-vous passé.</Vide>
      )}
      <Pagination {...history.pagination} libelle="rendez-vous passés" />

      <Link href="/rendez-vous" className="btn">
        Prendre un nouveau rendez-vous
      </Link>

      <MyAppointmentDialog opened={opened} agencyPhoneNumber={agencyPhoneNumber} onClose={() => setOpened(null)}
        onSuccess={(text) => { setOpened(null); setFeedback({ isError: false, text }); }} />
    </>
  );
}
