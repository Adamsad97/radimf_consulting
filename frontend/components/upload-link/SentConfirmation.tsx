import Pictogramme from "@/components/icones/Pictogramme";

/** Confirmation après un envoi par lien sécurisé (sans accès aux fichiers). */
export default function SentConfirmation({ names, sentAt }: { names: string[]; sentAt: string }) {
  return (
    <div className="booking">
      <h2>Documents envoyés</h2>
      <p>Merci. Vos documents ont été transmis à RADIMF le {sentAt}.</p>
      <ul className="files" aria-label="Documents envoyés">
        {names.map((name, index) => (
          <li key={`${index}-${name}`} className="file">
            <span className="file-thumb"><Pictogramme nom="coche" className="file-thumb-icone" /></span>
            <span className="file-name">{name}</span>
          </li>
        ))}
      </ul>
      <p className="note">
        Pour protéger vos informations, les documents envoyés ne sont plus accessibles et
        ce lien ne peut plus être utilisé.
      </p>
    </div>
  );
}
