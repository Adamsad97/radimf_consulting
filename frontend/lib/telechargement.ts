/** Téléchargements générés dans le navigateur (à appeler dans un gestionnaire d'événement). */

function telecharger(nomFichier: string, contenu: string, type: string): void {
  const url = URL.createObjectURL(new Blob([contenu], { type }));
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = nomFichier;
  lien.click();
  URL.revokeObjectURL(url);
}

/** Tableau en CSV (séparateur « ; » et BOM : ouverture correcte dans Excel). */
export function telechargerCsv(nomFichier: string, lignes: (string | number)[][]): void {
  const echapper = (valeur: string | number) => `"${String(valeur).replaceAll('"', '""')}"`;
  telecharger(nomFichier, "﻿" + lignes.map((ligne) => ligne.map(echapper).join(";")).join("\r\n"), "text/csv;charset=utf-8");
}

/** Données structurées en JSON lisible (export RGPD : format courant, réutilisable par une autre application). */
export const telechargerJson = (nomFichier: string, donnees: unknown) => telecharger(nomFichier, JSON.stringify(donnees, null, 2), "application/json;charset=utf-8");
