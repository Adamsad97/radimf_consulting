"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import BoutonTri from "@/components/ui/BoutonTri";
import Message from "@/components/ui/Message";
import Pagination from "@/components/ui/Pagination";
import { modelesInitiaux } from "@/lib/modeles-messages";
import { useModelesMessages } from "@/lib/modeles-messages-memoire";
import { useListe } from "@/components/ui/useListe";

const PAR_PAGE = 5;

/** Messages automatiques, 5 par page, du dernier modifié au plus ancien (ordre inversable) ; chacun s'ouvre sur sa page. */
export default function ListeModeles() {
  const enregistre = useSearchParams().get("enregistre");
  const liste = useListe(useModelesMessages(), { parPage: PAR_PAGE, dateDe: (modele) => modele.modifieLe });

  return (
    <>
      {enregistre && <Message type="succes">Le message « {enregistre} » a été enregistré.</Message>}
      <BoutonTri {...liste.tri} />
      <ul key={liste.cle} className="demandes liste-paginee">
        {liste.visibles.map((modele) => {
          const origine = modelesInitiaux.find((modeleDeLaListe) => modeleDeLaListe.id === modele.id);
          const personnalise = origine && (origine.emailObjet !== modele.emailObjet || origine.emailCorps !== modele.emailCorps);
          return (
            <li key={modele.id} className="demande">
              <span className="file-infos">
                <span className="file-name">
                  {modele.nom}
                  {personnalise && <span className="pill pill-apres">Personnalisé</span>}
                </span>
                <span className="file-meta">{modele.declencheur} · modifié le {modele.modifieLe}</span>
              </span>
              <Link href={`/espace-admin/parametrage/messages/${modele.id}`} className="file-action">
                Modifier
              </Link>
            </li>
          );
        })}
      </ul>
      <Pagination {...liste.pagination} libelle="messages" />
    </>
  );
}
