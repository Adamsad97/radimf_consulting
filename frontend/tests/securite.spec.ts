import { expect, test } from "@playwright/test";

test("le site envoie ses en-têtes de sécurité", async ({ request }) => {
  const reponse = await request.get("/");
  const enTetes = reponse.headers();
  expect(enTetes["content-security-policy"]).toContain("default-src 'self'");
  expect(enTetes["content-security-policy"]).toContain("object-src 'none'");
  expect(enTetes["x-frame-options"]).toBe("SAMEORIGIN");
  expect(enTetes["x-content-type-options"]).toBe("nosniff");
  expect(enTetes["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(enTetes["x-powered-by"]).toBeUndefined();
});
