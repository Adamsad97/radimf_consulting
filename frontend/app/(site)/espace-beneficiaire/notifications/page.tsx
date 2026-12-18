import type { Metadata } from "next";
import ListeNotifications from "@/components/notifications/ListeNotifications";

export const metadata: Metadata = {
  title: "Notifications",
};

export default function NotificationsPage() {
  return (
    <>
      <h2>Notifications</h2>
      <ListeNotifications />
    </>
  );
}
