/**
 * Tracé SVG d'un engrenage centré en (centreX, centreY) : dents trapézoïdales,
 * trou central (règle de remplissage « evenodd »).
 */
export function cheminEngrenage(centreX: number, centreY: number, rayon: number, dents: number, hauteurDent = rayon * 0.18): string {
  const rayonInterieur = rayon - hauteurDent;
  const angleParDent = (Math.PI * 2) / dents;
  const point = (distanceAuCentre: number, angle: number) =>
    `${(centreX + distanceAuCentre * Math.cos(angle)).toFixed(2)} ${(centreY + distanceAuCentre * Math.sin(angle)).toFixed(2)}`;

  const contour: string[] = [];
  for (let numeroDent = 0; numeroDent < dents; numeroDent++) {
    const angleDebut = numeroDent * angleParDent;
    contour.push(point(rayonInterieur, angleDebut), point(rayon, angleDebut + angleParDent * 0.12), point(rayon, angleDebut + angleParDent * 0.38), point(rayonInterieur, angleDebut + angleParDent * 0.5));
  }
  const rayonTrou = rayon * 0.42;
  return (
    `M${contour.join(" L")} Z ` +
    `M${centreX + rayonTrou} ${centreY} a${rayonTrou} ${rayonTrou} 0 1 0 ${-2 * rayonTrou} 0 a${rayonTrou} ${rayonTrou} 0 1 0 ${2 * rayonTrou} 0 Z`
  );
}
