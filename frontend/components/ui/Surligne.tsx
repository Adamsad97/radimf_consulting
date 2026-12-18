import { normaliser } from "@/lib/texte";

/**
 * Texte avec le terme recherché surligné (<mark>), sans tenir compte des accents ni des majuscules :
 * « aicha » surligne « Aïcha ». Sans terme, le texte est rendu tel quel.
 */
export default function Surligne({ texte, terme }: { texte: string; terme: string }) {
  if (!terme) return texte;
  // Même longueur que le texte : chaque caractère est simplifié à part (« ï » → « i »).
  const simplifie = [...texte].map((caractere) => normaliser(caractere) || caractere).join("");
  const morceaux: (string | { trouve: string })[] = [];
  let debut = 0;
  for (let position = simplifie.indexOf(terme); position >= 0; position = simplifie.indexOf(terme, debut)) {
    morceaux.push(texte.slice(debut, position), { trouve: texte.slice(position, position + terme.length) });
    debut = position + terme.length;
  }
  morceaux.push(texte.slice(debut));
  return morceaux.map((morceau, index) => (typeof morceau === "string" ? morceau : <mark key={index}>{morceau.trouve}</mark>));
}
