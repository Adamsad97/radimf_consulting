import Pictogramme from "@/components/icones/Pictogramme";
/** Confirmation après un envoi par lien sécurisé (sans accès aux fichiers). */
export default function ConfirmationEnvoi({ noms, date }: { noms: string[]; date: string }) {
  return (
    <div className="booking">
      <h2>Documents envoyés</h2>
      <p>Merci. Vos documents ont été transmis à RADIMF le {date}.</p>
      <ul className="files" aria-label="Documents envoyés">
        {noms.map((nom) => (
          <li key={nom} className="file">
            <span className="file-thumb"><Pictogramme nom="coche" className="file-thumb-icone" /></span>
            <span className="file-name">{nom}</span>
          </li>
        ))}
      </ul>
      <p className="note">
        Pour protéger vos informations, les documents envoyés ne sont plus accessibles et
        ce lien ne peut plus être utilisé.
      </p>
      <p className="hint">
        Démonstration uniquement : aucun document n&apos;a été réellement envoyé.
      </p>
    </div>
  );
}
