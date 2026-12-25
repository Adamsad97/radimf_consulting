import { randomInt } from "node:crypto";
import { expect, type Page } from "@playwright/test";

/** Personnel sans double authentification (comptes : backend/src/commands/prepare-test-database.ts). */
export type StaffMember = { staffCode: string };
export const administrator: StaffMember = { staffCode: "29470631V" };
export const agent: StaffMember = { staffCode: "27319485B" };
/** Gère aussi les agendas de ses collègues. */
export const agendaAgent: StaffMember = { staffCode: "63904718K" };

/** Ouvre une session, puis la page demandée. */
export async function signInAsStaff(page: Page, { staffCode }: StaffMember, path: string) {
  // Une adresse IP par test : l'API limite les essais de connexion par compte et par adresse.
  await page.context().setExtraHTTPHeaders({ "X-Forwarded-For": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}` });
  await page.goto(`/connexion-pro?suite=${path}`);
  await page.waitForLoadState("networkidle");
  await page.locator('input[name="identifier"]').fill(staffCode);
  await page.locator('input[name="password"]').fill("Radimf2026!");
  await page.getByRole("button", { name: "Se connecter" }).click();
  // L'adresse de connexion contient aussi la page demandée : comparer le chemin seul.
  await expect(page).toHaveURL(({ pathname }) => pathname === path, { timeout: 15_000 });
}
