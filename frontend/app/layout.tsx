import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { site } from "@/lib/site";
import { SCRIPT_THEME } from "@/lib/theme";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  alternates: { canonical: "./" },
  openGraph: { type: "website", locale: "fr_FR", siteName: "RADIMF — Services & Consulting" },
  title: {
    default: "RADIMF — Services & Consulting",
    template: "%s | RADIMF",
  },
  description:
    "Information, orientation, accompagnement administratif et social, médiation interculturelle et consulting, depuis Poitiers et partout en France.",
};

/** Couleur de la barre du navigateur (mobile) selon le thème du système. */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#244b3c" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1512" },
  ],
};

/**
 * Police Inter : téléchargée à la compilation et servie par le site lui-même
 * (aucun appel à Google pendant la visite, pas de décalage à l'affichage).
 */
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Le script pose data-theme avant le premier affichage (pas de flash) : React doit accepter cet attribut.
    <html lang="fr" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_THEME }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
