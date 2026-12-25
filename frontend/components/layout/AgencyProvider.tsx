"use client";

import { createContext, useContext, type ReactNode } from "react";
import { defaultAgency, type Agency } from "@/lib/agency";

const AgencyContext = createContext(defaultAgency);

/** Coordonnées de l'agence pour les composants du navigateur ; ceux du serveur appellent `fetchAgency`. */
export const useAgency = () => useContext(AgencyContext);
export default function AgencyProvider({ agency, children }: { agency: Agency; children: ReactNode }) {
  return <AgencyContext value={agency}>{children}</AgencyContext>;
}
