import { randomInt } from "node:crypto";
import { expect, type Page } from "@playwright/test";

/** Personnel sans double authentification (comptes : backend/src/commands/prepare-test-database.ts). */
export type StaffMember = { staffCode: string };
export const administrator: StaffMember = { staffCode: "29470631V" };
export const agent: StaffMember = { staffCode: "27319485B" };
/** Gère aussi les agendas de ses collègues. */
export const agendaAgent: StaffMember = { staffCode: "63904718K" };

/** Dossiers de test : backend/src/commands/insert-test-case-files.ts. */
export const caseFileAgent: StaffMember = { staffCode: "70382645P" };
/** `number` : 101 pour RAD-2026-9101. */
export const getCaseFilePath = (number: number) => `/espace-pro/dossiers/00000000-0000-4000-8000-000000000${number}`;
/** Démarches de Nina Faye : 109 à 111. */
export const getMyCaseFilePath = (number: number) => `/espace-beneficiaire/mes-demarches/00000000-0000-4000-8000-000000000${number}`;

/** Une adresse IP par test : l'API limite les connexions et les réservations par adresse. */
export const setOwnIpAddress = (page: Page) =>
  page.context().setExtraHTTPHeaders({ "X-Forwarded-For": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}` });

/** Ouvre une session, puis la page demandée. */
export const signInAsStaff = (page: Page, { staffCode }: StaffMember, path: string) => signIn(page, "/connexion-pro", staffCode, path);
/** Nina Faye : des rendez-vous à venir, imminent et passé. La connexion ramène toujours dans son espace, d'où la seconde ouverture. */
export async function signInAsBeneficiary(page: Page, path: string, email = "nina@exemple.fr") {
  await signIn(page, "/connexion", email, "/espace-beneficiaire/rendez-vous");
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

async function signIn(page: Page, signInPath: string, identifier: string, path: string) {
  await setOwnIpAddress(page);
  await page.goto(`${signInPath}?suite=${path}`);
  await page.waitForLoadState("networkidle");
  await page.locator('input[name="identifier"]').fill(identifier);
  await page.locator('input[name="password"]').fill("Radimf2026!");
  await page.getByRole("button", { name: "Se connecter" }).click();
  // L'adresse de connexion contient aussi la page demandée : comparer le chemin seul.
  await expect(page).toHaveURL(({ pathname }) => pathname === path, { timeout: 15_000 });
}
