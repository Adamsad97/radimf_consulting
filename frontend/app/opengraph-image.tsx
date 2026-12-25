import { ImageResponse } from "next/og";
import EmblemeRadimf from "@/components/layout/EmblemeRadimf";
import { fetchAgency } from "@/lib/fetch-agency";

export const alt = "RADIMF — Services & Consulting : le bon chemin ensemble, depuis Poitiers et partout en France";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Aperçu affiché quand on partage un lien du site (couleurs de la charte). */
export default async function Image() {
  const agency = await fetchAgency();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: "60px 90px",
        background: "linear-gradient(110deg, #17392f 0%, #2b5544 62%, #48705a 100%)", color: "white" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <EmblemeRadimf taille={72} rayon={18} />
          <div style={{ fontSize: 30, letterSpacing: 6, color: "#d1a477", fontWeight: 700 }}>RADIMF · SERVICES & CONSULTING</div>
        </div>
        <div style={{ fontSize: 96, fontWeight: 800, marginTop: 24 }}>{agency.slogan}</div>
        <div style={{ width: 360, height: 6, borderRadius: 3, background: "#d1a477", marginTop: 28 }} />
        <div style={{ fontSize: 36, marginTop: 40, color: "#dfe9e0" }}>Comprendre · Orienter · Accompagner · Relier</div>
        <div style={{ fontSize: 30, marginTop: 14, color: "#dfe9e0" }}>{agency.serviceArea}</div>
      </div>
    ),
    size,
  );
}
