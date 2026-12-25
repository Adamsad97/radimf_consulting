import { expect as baseExpect, test } from "@playwright/test";
import { readLatestEmail } from "./read-email";
import { setOwnIpAddress } from "./sign-in";

/** En développement, la première action de chaque page attend sa compilation. */
const expect = baseExpect.configure({ timeout: 15_000 });

/** Lien d'envoi sécurisé d'Awa Sow, sans compte (backend/src/commands/insert-test-case-files.ts). */
test.slow();

const createFile = (name: string) => ({ name, mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%%EOF") });

test("code reçu par e-mail, envoi des pièces, puis lien inutilisable", async ({ page }) => {
  await setOwnIpAddress(page);
  await page.goto("/depot/lien-de-test-envoi");
  await page.waitForLoadState("networkidle");
  await expect(page.getByText("RAD-2026-9112")).toBeVisible();
  // L'adresse complète n'apparaît jamais.
  await expect(page.getByText("awa.sow@exemple.fr")).toHaveCount(0);
  const askedAt = new Date();
  await page.getByRole("button", { name: "Recevoir le code" }).click();
  const codeField = page.getByLabel(/Code de vérification/);
  await expect(codeField).toBeVisible();
  const [code] = (await readLatestEmail("awa.sow@exemple.fr", askedAt)).match(/\b\d{6}\b(?=[^]*$)/) ?? [""];
  expect(code).not.toBe("");

  await codeField.fill(code === "000000" ? "111111" : "000000");
  await codeField.press("Enter");
  await expect(page.getByText("Ce code est incorrect ou a expiré.")).toBeVisible();
  await codeField.fill(code);
  await codeField.press("Enter");
  await expect(page.locator(".requested-names")).toHaveText("Photos d'identité");

  await page.locator('input[type="file"]').setInputFiles([createFile("photos.pdf"), createFile("autre.pdf")]);
  const sendButton = page.getByRole("button", { name: "Envoyer 2 documents" });
  await page.getByLabel(/J'ai vérifié mes documents/).check();
  await sendButton.click();
  await expect(page.getByText("Indiquez à quelle pièce correspond chaque document.")).toBeVisible();
  await page.getByLabel("Pièce correspondant à photos.pdf").selectOption("Photos d'identité");
  await page.getByLabel("Pièce correspondant à autre.pdf").selectOption("Autre document");
  await sendButton.click();
  await expect(page.getByRole("heading", { name: "Documents envoyés" })).toBeVisible();
  await expect(page.getByLabel("Documents envoyés").locator("li")).toHaveCount(2);

  await page.reload();
  await expect(page.getByText("Ce lien a déjà été utilisé : il ne permet qu'un seul envoi.")).toBeVisible();
});

for (const [token, reason] of [["lien-de-test-expire", "Ce lien a expiré."], ["lien-de-test-utilise", "Ce lien a déjà été utilisé"], ["inconnu", "Ce lien n'est pas valide."]]) {
  test(`lien indisponible : ${token}`, async ({ page }) => {
    await page.goto(`/depot/${token}`);
    await expect(page.getByText(reason)).toBeVisible();
    await expect(page.getByRole("link", { name: "Contacter RADIMF" })).toBeVisible();
  });
}
