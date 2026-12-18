import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

/** Icône du site et de l'application : monogramme RADIMF provisoire (en attendant le logo). Styles en ligne : seuls compris par next/og. */
export default function Icone() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
        background: "#244b3c", color: "#d1a477", fontSize: 340, fontWeight: 800, borderRadius: 96 }}>
        R
      </div>
    ),
    size,
  );
}
