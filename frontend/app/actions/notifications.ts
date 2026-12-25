"use server";

import { toActionResult } from "@/lib/action-result";
import { callApi } from "@/lib/api-client";
import { NOTIFICATIONS_PER_PAGE, type NotificationFilters, type NotificationPage } from "@/lib/notifications";

/** Notifications de la personne connectée, bénéficiaire ou agent. */
export const fetchNotifications = async ({ order, page }: NotificationFilters) =>
  toActionResult(await callApi<NotificationPage>("GET", `/my-notifications?${new URLSearchParams({ order, page: String(page), pageSize: String(NOTIFICATIONS_PER_PAGE) })}`));

export const markNotificationAsRead = async (notificationId: string) =>
  toActionResult(await callApi("POST", `/my-notifications/${encodeURIComponent(notificationId)}/read`)).error;
export const markAllNotificationsAsRead = async () => toActionResult(await callApi("POST", "/my-notifications/read-all")).error;
