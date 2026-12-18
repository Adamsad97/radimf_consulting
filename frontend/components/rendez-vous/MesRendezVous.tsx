"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import CarteRendezVous from "@/components/rendez-vous/CarteRendezVous";
import FenetreAnnulation from "@/components/rendez-vous/FenetreAnnulation";
import FenetreModification from "@/components/rendez-vous/FenetreModification";
import Message from "@/components/ui/Message";
import Vide from "@/components/ui/Vide";
import {
  DELAI_MODIFICATION_HEURES,
  debutDe,
  estAVenir,
  estTropProche,
  jourDe,
  mesRendezVousFictifs,
  type RendezVousBeneficiaire,
} from "@/lib/mes-rendez-vous";
import { versDateIso } from "@/lib/dates";
import { jourLong, periodeReservable, type Periode } from "@/lib/rendez-vous";
import { site } from "@/lib/site";

type Retour = { type: "succes" | "alerte"; texte: string };

/**
 * Rendez-vous du bénéficiaire : à venir, historique, modification, annulation.
 * Aucun changement réel tant que le back-end n'est pas branché.
 */
/** `maintenant` : heure de la visite (ISO), fournie par la page. */
export default function MesRendezVous({ maintenant }: { maintenant: string }) {
  const [rendezVous, setRendezVous] = useState(mesRendezVousFictifs);
  const [aModifier, setAModifier] = useState<RendezVousBeneficiaire | null>(null);
  const [aAnnuler, setAAnnuler] = useState<RendezVousBeneficiaire | null>(null);
  const [periode, setPeriode] = useState<Periode | null>(null);
  const [retour, setRetour] = useState<Retour | null>(null);
  const retourRef = useRef<HTMLParagraphElement>(null);

  // Le message peut apparaître hors de l'écran : on le fait défiler jusqu'à lui.
  useEffect(() => {
    if (retour) retourRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [retour]);

  const aVenir = rendezVous
    .filter((rdv) => estAVenir(rdv, new Date(maintenant)))
    .sort((premierRendezVous, secondRendezVous) => debutDe(premierRendezVous).getTime() - debutDe(secondRendezVous).getTime());
  const historique = rendezVous
    .filter((rdv) => !estAVenir(rdv, new Date(maintenant)))
    .sort((premierRendezVous, secondRendezVous) => debutDe(secondRendezVous).getTime() - debutDe(premierRendezVous).getTime());

  /** Les modifications en ligne ne sont possibles qu'avant un certain délai. */
  function delaiRespecte(rdv: RendezVousBeneficiaire): boolean {
    if (!estTropProche(rdv, new Date())) return true;
    setRetour({
      type: "alerte",
      texte: `Ce rendez-vous a lieu dans moins de ${DELAI_MODIFICATION_HEURES} h : il ne peut plus être modifié ni annulé en ligne. Contactez RADIMF au ${site.phone}.`,
    });
    return false;
  }

  function ouvrirModification(rdv: RendezVousBeneficiaire) {
    if (!delaiRespecte(rdv)) return;
    setPeriode(periodeReservable(new Date()));
    setAModifier(rdv);
  }

  function modifier(jour: Date, heure: string) {
    if (!aModifier) return;
    // TODO : enregistrer la modification via l'API (le créneau libre est confirmé immédiatement).
    setRendezVous((liste) =>
      liste.map((rendezVousDeLaListe) =>
        rendezVousDeLaListe.id === aModifier.id ? { ...rendezVousDeLaListe, date: versDateIso(jour), heure, statut: "confirme" } : rendezVousDeLaListe,
      ),
    );
    setRetour({
      type: "succes",
      texte: `Votre rendez-vous a bien été déplacé au ${jourLong(jour)} à ${heure}. Il est confirmé.`,
    });
    setAModifier(null);
  }

  function annuler() {
    if (!aAnnuler) return;
    // TODO : envoyer l'annulation (et le motif) à l'API.
    setRendezVous((liste) =>
      liste.map((rendezVousDeLaListe) => (rendezVousDeLaListe.id === aAnnuler.id ? { ...rendezVousDeLaListe, statut: "annule" } : rendezVousDeLaListe)),
    );
    setRetour({
      type: "succes",
      texte: `Votre rendez-vous du ${jourLong(jourDe(aAnnuler))} à ${aAnnuler.heure} a bien été annulé.`,
    });
    setAAnnuler(null);
  }

  return (
    <>
      {retour && (
        <Message type={retour.type} ref={retourRef}>
          {retour.texte}
        </Message>
      )}

      <h3>À venir</h3>
      {aVenir.length > 0 ? (
        <ul className="rdv-list">
          {aVenir.map((rdv) => (
            <CarteRendezVous
              key={rdv.id}
              rdv={rdv}
              onModifier={() => ouvrirModification(rdv)}
              onAnnuler={() => delaiRespecte(rdv) && setAAnnuler(rdv)}
            />
          ))}
        </ul>
      ) : (
        <Vide>Vous n&apos;avez aucun rendez-vous à venir.</Vide>
      )}

      <h3>Historique</h3>
      {historique.length > 0 ? (
        <ul className="rdv-list">
          {historique.map((rdv) => (
            <CarteRendezVous key={rdv.id} rdv={rdv} passe={rdv.statut === "confirme"} />
          ))}
        </ul>
      ) : (
        <Vide>Aucun rendez-vous passé.</Vide>
      )}

      <Link href="/rendez-vous" className="btn">
        Prendre un nouveau rendez-vous
      </Link>

      <FenetreModification
        rdv={aModifier}
        periode={periode}
        onFermer={() => setAModifier(null)}
        onValider={modifier}
      />
      <FenetreAnnulation rdv={aAnnuler} onFermer={() => setAAnnuler(null)} onConfirmer={annuler} />
    </>
  );
}
