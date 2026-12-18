import Link from "next/link";
import { NON_AFFECTES } from "@/lib/affectations";
import { nomCompte, type Compte } from "@/lib/comptes";

type Props = {
  agents: Compte[];
  nombres: Record<string, number>;
};

/** Charge de chaque agent ; chaque carte ouvre la page de ses bénéficiaires. */
export default function RepartitionAgents({ agents, nombres }: Props) {
  const groupes = [
    ...agents
      // Un agent désactivé n'apparaît que s'il lui reste des bénéficiaires à réaffecter.
      .filter((agent) => agent.actif || (nombres[agent.id] ?? 0) > 0)
      .map((agent) => ({ id: agent.id, nom: nomCompte(agent), desactive: !agent.actif })),
    { id: NON_AFFECTES, nom: "Non affectés", desactive: false },
  ];

  return (
    <ul className="repartition">
      {groupes.map((groupe) => {
        const nombre = nombres[groupe.id] ?? 0;
        const alerte = (groupe.desactive || groupe.id === NON_AFFECTES) && nombre > 0;
        return (
          <li key={groupe.id}>
            <Link href={`/espace-admin/affectations/${groupe.id}`} className="repartition-carte">
              <span className="repartition-nom">
                {groupe.nom}
                {groupe.desactive && <span className="pill pill-a-faire pill-apres">Désactivé</span>}
              </span>
              <span className={alerte ? "repartition-nombre repartition-nombre-alerte" : "repartition-nombre"}>
                {nombre}
              </span>
              <span className="file-meta">{nombre > 1 ? "bénéficiaires" : "bénéficiaire"}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
