"use client";

import { useId } from "react";
import LigneSansRdv, { type NouveauRdv } from "@/components/admin/LigneSansRdv";
import LigneTransfert, { type Transfert } from "@/components/admin/LigneTransfert";
import Fenetre from "@/components/ui/Fenetre";
import Message from "@/components/ui/Message";
import { depuisDateIso } from "@/lib/dates";
import { jourLong, type Periode } from "@/lib/rendez-vous";
import { finirPhrase } from "@/lib/texte";

/** Au-delà, les bénéficiaires sans rendez-vous sont résumés en une ligne (réaffectation groupée). */
const MAX_LIGNES_SANS_RDV = 5;

type Props = {
  ouvert: boolean;
  nombre: number;
  nomSource: string;
  nomDestination: string;
  agendaDestination: string;
  transferts: Transfert[];
  /** Bénéficiaires sélectionnés sans rendez-vous à venir. */
  sansRdv: { id: string; nom: string }[];
  nouveaux: NouveauRdv[];
  periode: Periode | null;
  onTransferts: (transferts: Transfert[]) => void;
  onNouveaux: (nouveaux: NouveauRdv[]) => void;
  onConfirmer: () => void;
  onFermer: () => void;
};

/**
 * Confirmation d'une réaffectation : les créneaux libres du nouvel agent sont
 * toujours visibles, pour convenir d'un créneau avec le bénéficiaire (au téléphone
 * par exemple), et un récapitulatif à lui communiquer est affiché avant de valider.
 */
export default function FenetreReaffectation({
  ouvert, nombre, nomSource, nomDestination, agendaDestination, transferts, sansRdv, nouveaux, periode,
  onTransferts, onNouveaux, onConfirmer, onFermer,
}: Props) {
  const titreId = useId();
  const seul = nombre === 1;
  const aChoisir =
    transferts.filter((transfert) => !transfert.retenu).length + nouveaux.filter((nouveauRdv) => !nouveauRdv.retenu).length;
  const recap = [
    ...transferts.flatMap((transfert) => (transfert.retenu ? [{ nom: transfert.rdv.beneficiaire.nom, ...transfert.retenu }] : [])),
    ...nouveaux.flatMap((nouveauRdv) => (nouveauRdv.retenu ? [{ nom: nouveauRdv.nom, ...nouveauRdv.retenu }] : [])),
  ];

  return (
    <Fenetre ouvert={ouvert} onFermer={onFermer} titreId={titreId} className="modal modal-large">
      <h2 id={titreId}>Confirmer la réaffectation</h2>
      <p>
        <strong>{nombre}</strong> bénéficiaire{nombre > 1 ? "s" : ""} de « {nomSource} »{" "}
        {nombre > 1 ? "seront confiés" : "sera confié"} à <strong>{finirPhrase(nomDestination)}</strong>
      </p>

      {periode && (
        <>
          <h3>Rendez-vous avec {nomDestination}</h3>
          <ul className="demandes">
            {transferts.map((transfert, index) => (
              <LigneTransfert key={transfert.rdv.id} transfert={transfert} agendaDestination={agendaDestination}
                nomDestination={nomDestination} periode={periode} ouvert={seul || !transfert.libre}
                onChange={(modifie) => onTransferts(transferts.map((transfertExistant, positionTransfert) => (positionTransfert === index ? modifie : transfertExistant)))} />
            ))}
            {sansRdv.length <= MAX_LIGNES_SANS_RDV &&
              sansRdv.map((sanRdv) => (
                <LigneSansRdv key={sanRdv.id} nom={sanRdv.nom} agendaDestination={agendaDestination} nomDestination={nomDestination}
                  periode={periode} programme={nouveaux.find((nouveauRdv) => nouveauRdv.beneficiaireId === sanRdv.id) ?? null}
                  onProgrammer={() =>
                    onNouveaux([...nouveaux, { beneficiaireId: sanRdv.id, nom: sanRdv.nom, consultationId: "orientation", retenu: null }])}
                  onChange={(programme) =>
                    onNouveaux(programme
                      ? nouveaux.map((nouveauRdv) => (nouveauRdv.beneficiaireId === sanRdv.id ? programme : nouveauRdv))
                      : nouveaux.filter((nouveauRdv) => nouveauRdv.beneficiaireId !== sanRdv.id))} />
              ))}
          </ul>
          {sansRdv.length > MAX_LIGNES_SANS_RDV && (
            <p className="hint">
              {sansRdv.length} bénéficiaires n&apos;ont pas de rendez-vous à venir : {nomDestination} pourra les
              programmer depuis son agenda.
            </p>
          )}
        </>
      )}

      {recap.length > 0 && (
        <div className="recap-creneaux">
          <h3>À communiquer {recap.length > 1 ? "aux bénéficiaires" : "au bénéficiaire"}</h3>
          <ul>
            {recap.map((ligneRecapitulatif) => (
              <li key={`${ligneRecapitulatif.nom}-${ligneRecapitulatif.date}-${ligneRecapitulatif.heure}`}>
                <strong>{ligneRecapitulatif.nom}</strong> : {jourLong(depuisDateIso(ligneRecapitulatif.date))} à {ligneRecapitulatif.heure}, avec {nomDestination}
              </li>
            ))}
          </ul>
        </div>
      )}

      {aChoisir > 0 && (
        <Message type="alerte">
          {aChoisir > 1
            ? `Choisissez un créneau pour les ${aChoisir} rendez-vous restants.`
            : "Choisissez un créneau pour le rendez-vous restant."}
        </Message>
      )}

      <p className="hint">Les agents concernés et les bénéficiaires seront prévenus.</p>
      <div className="booking-actions">
        <button type="button" className="btn btn-outline" onClick={onFermer}>
          Annuler
        </button>
        <button type="button" className="btn" disabled={aChoisir > 0} onClick={onConfirmer}>
          Réaffecter
        </button>
      </div>
    </Fenetre>
  );
}
