/** Appareils connectés : ce que le navigateur annonce de lui-même (une indication pour se repérer, pas une preuve). */
export type OpenSession = {
  id: string;
  createdAt: string;
  lastActiveAt: string;
  /** Session de l'appareil utilisé en ce moment (ne se déconnecte pas d'ici : bouton « Se déconnecter »). */
  isCurrent: boolean;
  deviceType: "computer" | "phone" | "tablet" | "unknown";
  browser: string | null;
  operatingSystem: string | null;
};
export type StaffSession = OpenSession & { accountId: string; accountName: string };

const deviceTypeLabels: Record<OpenSession["deviceType"], string> = {
  computer: "Ordinateur",
  phone: "Téléphone",
  tablet: "Tablette",
  unknown: "Appareil inconnu",
};
export const getDeviceLabel = ({ deviceType }: OpenSession) => deviceTypeLabels[deviceType];
/** « Chrome sur Windows ». */
export const getBrowserLabel = ({ browser, operatingSystem }: OpenSession) =>
  [browser ?? "Navigateur inconnu", operatingSystem].filter(Boolean).join(" sur ");
