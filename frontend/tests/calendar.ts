import { expect, type Locator } from "@playwright/test";

/** Jour de la semaine des rendez-vous de test (`weekday` : 0 pour lundi, 7 pour le lundi suivant), comme dans prepare-test-database.ts. */
export function getTestDay(weekday: number) {
  const day = new Date(`${new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(new Date())}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 14 - ((day.getUTCDay() + 6) % 7) + weekday);
  const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr-FR", { ...options, timeZone: "UTC" }).format(day);
  return { iso: day.toISOString().slice(0, 10), month: format({ month: "long", year: "numeric" }), label: format({ dateStyle: "full" }) };
}

/** Affiche un jour dans le calendrier des créneaux. */
export async function openCalendarDay(container: Locator, { month, label }: { month: string; label: string }) {
  const calendar = container.locator(".calendar");
  await expect(calendar).toHaveAttribute("aria-busy", "false");
  while ((await calendar.locator(".calendar-title").innerText()).toLowerCase() !== month) {
    await calendar.getByRole("button", { name: "Mois suivant" }).click();
    await expect(calendar).toHaveAttribute("aria-busy", "false");
  }
  return calendar.getByRole("button", { name: label });
}
