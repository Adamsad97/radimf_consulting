import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect } from "@playwright/test";

const MAIL_DIRECTORY = join(__dirname, "../../backend/var/mail");

/** Texte du dernier e-mail écrit par l'API de test pour cette adresse depuis `sentAfter`. */
export async function readLatestEmail(recipient: string, sentAfter: Date): Promise<string> {
  let content = "";
  await expect(async () => {
    const oldestName = sentAfter.toISOString().replace(/[:.]/g, "-");
    const fileNames = (await readdir(MAIL_DIRECTORY)).filter((fileName) => fileName >= oldestName).sort().reverse();
    const emails = await Promise.all(fileNames.map((fileName) => readFile(join(MAIL_DIRECTORY, fileName), "utf8")));
    content = emails.find((email) => email.includes(recipient)) ?? "";
    expect(content).not.toBe("");
  }).toPass({ timeout: 10_000 });
  // Format « quoted-printable » : lignes coupées par « = » et signe « = » écrit « =3D ».
  return content.replace(/=\r?\n/g, "").replace(/=3D/g, "=");
}
