import type { NextConfig } from "next";
import { versDateIso } from "./lib/dates";

const enDeveloppement = process.env.NODE_ENV === "development";

/**
 * Politique de sécurité du contenu : seules les ressources du site lui-même sont chargées.
 * Sans « nonce » : incompatible avec le pré-rendu partiel (voir le guide Next.js « Content Security Policy »).
 * « unsafe-eval » seulement en développement (outils de React) ; blob: pour l'aperçu des fichiers choisis.
 */
const politiqueContenu = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${enDeveloppement ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  `connect-src 'self'${enDeveloppement ? " ws://localhost:*" : ""}`,
  "frame-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  ...(enDeveloppement ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const enTetesSecurite = [
  { key: "Content-Security-Policy", value: politiqueContenu },
  // Le site ne s'affiche pas dans le site d'un autre (piège au clic) ; l'aperçu des documents reste possible.
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  // HTTPS imposé pendant deux ans (pas en développement : localhost reste en HTTP).
  ...(enDeveloppement ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  // Dossier à part pour les tests (playwright.config.ts) : ils tournent à côté de `npm run dev`.
  distDir: process.env.NEXT_DIST_DIR,
  // Jour de référence des données de démonstration (lib/dates-demo.ts), fixé au démarrage ou au build.
  env: { JOUR_DEMO: versDateIso(new Date()) },
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // Documents envoyés : la limite réglée par l'administrateur, 50 Mo au plus, est vérifiée par l'API ; 1 Mo de marge pour le formulaire.
  experimental: { serverActions: { bodySizeLimit: "51mb" }, proxyClientMaxBodySize: "51mb" },
  headers: async () => [{ source: "/(.*)", headers: enTetesSecurite }],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
