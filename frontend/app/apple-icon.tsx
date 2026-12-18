import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Icône pour l'écran d'accueil des iPhone : monogramme RADIMF provisoire (en attendant le logo). Styles en ligne : seuls compris par next/og. */
export default function Icone() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
        background: "#244b3c", color: "#d1a477", fontSize: 120, fontWeight: 800, borderRadius: 0 }}>
        R
      </div>
    ),
    size,
  );
}
