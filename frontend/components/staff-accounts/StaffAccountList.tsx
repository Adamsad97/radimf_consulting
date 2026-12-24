"use client";

import { useEffect, useId, useState } from "react";
import {
  createStaffAccount, fetchEditedStaffAccount, reactivateStaffAccount, resendStaffCode, resendStaffInvitation, searchStaffAccounts, updateStaffAccount,
} from "@/app/actions/staff-accounts";
import BlockAccountDialog from "@/components/staff-accounts/BlockAccountDialog";
import StaffAccountCard from "@/components/staff-accounts/StaffAccountCard";
import StaffAccountDialog from "@/components/staff-accounts/StaffAccountDialog";
import BoutonTri from "@/components/ui/BoutonTri";
import Pagination from "@/components/ui/Pagination";
import { useActionFeedback } from "@/components/ui/useActionFeedback";
import { useConfirmation } from "@/components/ui/useConfirmation";
import { useListe } from "@/components/ui/useListe";
import Vide from "@/components/ui/Vide";
import { getFullName } from "@/lib/person";
import { accountTabs, getAccountTab, type AccountTab, type EditedStaffAccount, type StaffAccount, type StaffAccountValues } from "@/lib/staff-accounts";

const ACCOUNTS_PER_PAGE = 5;
const SEARCH_DELAY_IN_MILLISECONDS = 300;

type Props = {
  accounts: StaffAccount[];
  currentAccountId: string;
  /** Bénéficiaires suivis par chaque agent (aucun : agent absent). */
  beneficiaryCounts: Record<string, number>;
};

/** Comptes (agents et administrateurs) : liste, création, modification, blocage et réactivation. */
export default function StaffAccountList({ accounts, currentAccountId, beneficiaryCounts }: Props) {
  const searchId = useId();
  const [tab, setTab] = useState<AccountTab>("active");
  const [search, setSearch] = useState("");
  const [foundAccountIds, setFoundAccountIds] = useState<string[] | null>(null);
  const [editedAccount, setEditedAccount] = useState<EditedStaffAccount | "new" | null>(null);
  // Change à chaque enregistrement : une donnée affichée avec l'œil est de nouveau masquée, et non périmée.
  const [updateCount, setUpdateCount] = useState(0);
  const [accountToBlock, setAccountToBlock] = useState<StaffAccount | null>(null);
  const confirmation = useConfirmation();
  const feedback = useActionFeedback();
  const list = useListe(
    accounts.filter((account) => getAccountTab(account) === tab && (!foundAccountIds || foundAccountIds.includes(account.id))),
    { parPage: ACCOUNTS_PER_PAGE, dateDe: (account) => account.createdAt },
  );

  // Recherche faite par l'API, une fois la saisie terminée.
  useEffect(() => {
    if (!search.trim()) return;
    let isOutdated = false;
    const timer = setTimeout(async () => {
      const result = await searchStaffAccounts(search);
      if (!isOutdated && result.error === null) setFoundAccountIds(result.data);
    }, SEARCH_DELAY_IN_MILLISECONDS);
    return () => { isOutdated = true; clearTimeout(timer); };
  }, [search]);

  function changeSearch(newSearch: string) {
    setSearch(newSearch);
    if (!newSearch.trim()) setFoundAccountIds(null);
    list.allerA(1);
  }

  function changeTab(newTab: AccountTab) {
    setTab(newTab);
    list.allerA(1);
  }

  const getSubstituteName = ({ substituteAccountId }: StaffAccount) => {
    const substitute = accounts.find(({ id }) => id === substituteAccountId);
    return substitute ? getFullName(substitute) : null;
  };

  async function openEdition(account: StaffAccount) {
    const result = await fetchEditedStaffAccount(account.id);
    if (result.error !== null) return feedback.showError(result.error);
    setEditedAccount(result.data);
  }

  /** Message d'erreur à afficher dans la fenêtre, ou null si le compte est enregistré. */
  async function save(values: StaffAccountValues): Promise<string | null> {
    const isNew = editedAccount === "new";
    const result = isNew || !editedAccount ? await createStaffAccount(values) : await updateStaffAccount(editedAccount.id, values);
    if (result.error !== null) return result.error;
    const { isInvitationSent } = result.data;
    const savedText = isNew ? `Compte créé pour ${getFullName(values)}.` : `Le compte de ${getFullName(values)} a été mis à jour.`;
    if (isInvitationSent === false) feedback.showError(`${savedText} L'invitation n'est pas partie : utilisez « Renvoyer l'invitation ».`);
    else feedback.showSuccess(isInvitationSent ? `${savedText} L'invitation, avec son identifiant de connexion, est envoyée à ${values.email}.` : savedText);
    if (isNew) {
      // Aller à la page où le nouveau compte apparaît, selon le tri choisi.
      changeSearch("");
      setTab("active");
      list.allerA(list.tri.ordre === "recent" ? 1 : Infinity);
    }
    setEditedAccount(null);
    setUpdateCount(updateCount + 1);
    return null;
  }

  function confirmReactivation(account: StaffAccount) {
    const fullName = getFullName(account);
    const substituteName = getSubstituteName(account);
    confirmation.demander({
      titre: "Réactiver ce compte ?", libelleConfirmer: "Réactiver le compte", danger: false,
      texte: `${fullName} pourra de nouveau se connecter.${substituteName ? ` Ses dossiers lui reviennent : ${substituteName} n'y aura plus accès.` : ""}`,
      caseAConfirmer: `Je confirme la réactivation du compte de ${fullName}`,
      action: () => feedback.run(async () => (await reactivateStaffAccount(account.id)).error,
        `Le compte de ${fullName} est réactivé.${substituteName ? ` Il retrouve ses dossiers ; ${substituteName} n'y a plus accès.` : ""}`),
    });
  }

  /** Identifiant oublié, ou invitation perdue : renvoyé à l'adresse de contact, sans le montrer à l'administrateur. */
  const resendAccess = (account: StaffAccount) =>
    account.status === "invited"
      ? feedback.run(async () => (await resendStaffInvitation(account.id)).error,
        `L'invitation de ${getFullName(account)} a été renvoyée à son adresse de contact (${account.maskedEmail}).`)
      : feedback.run(async () => (await resendStaffCode(account.id)).error,
        `L'identifiant de connexion de ${getFullName(account)} a été renvoyé à son adresse de contact (${account.maskedEmail}).`);

  return (
    <>
      {feedback.message}
      <div className="booking-actions">
        <button type="button" className="btn" onClick={() => setEditedAccount("new")}>
          + Créer un compte
        </button>
      </div>

      <div className="onglets" role="tablist" aria-label="État des comptes">
        {(Object.keys(accountTabs) as AccountTab[]).map((possibleTab) => (
          <button key={possibleTab} type="button" role="tab" aria-selected={tab === possibleTab}
            className={tab === possibleTab ? "onglet onglet-actif bouton-lien" : "onglet bouton-lien"} onClick={() => changeTab(possibleTab)}>
            {accountTabs[possibleTab]} ({accounts.filter((account) => getAccountTab(account) === possibleTab).length})
          </button>
        ))}
      </div>

      <div className="filtres-journal">
        <div className="filtre">
          <label htmlFor={searchId} className="recherche-label">Rechercher</label>
          <input id={searchId} type="search" placeholder="Nom, rôle, identifiant ou e-mail" value={search}
            onChange={(event) => changeSearch(event.target.value)} />
        </div>
        <BoutonTri {...list.tri} />
      </div>

      {list.visibles.length > 0 ? (
        <ul key={`${tab}-${list.cle}`} className="demandes liste-paginee">
          {list.visibles.map((account) => (
            <StaffAccountCard key={`${account.id}-${updateCount}`} account={account} isCurrentAccount={account.id === currentAccountId}
              beneficiaryCount={beneficiaryCounts[account.id] ?? 0} substituteName={getSubstituteName(account)}
              onEdit={() => openEdition(account)} onBlock={() => setAccountToBlock(account)} onReactivate={() => confirmReactivation(account)}
              onResendAccess={() => resendAccess(account)} onError={feedback.showError} />
          ))}
        </ul>
      ) : (
        <Vide>{search.trim() ? "Aucun compte ne correspond à cette recherche." : `Aucun compte dans « ${accountTabs[tab]} ».`}</Vide>
      )}
      <Pagination {...list.pagination} libelle="comptes" />

      <StaffAccountDialog account={editedAccount} onClose={() => setEditedAccount(null)} onSave={save} />
      <BlockAccountDialog account={accountToBlock} beneficiaryCount={accountToBlock ? beneficiaryCounts[accountToBlock.id] ?? 0 : 0}
        activeAgents={accounts.filter(({ role, status }) => role === "agent" && status === "active")}
        onClose={() => setAccountToBlock(null)}
        onBlocked={(message, newTab) => { feedback.showSuccess(message); setAccountToBlock(null); changeTab(newTab); }} />
      {confirmation.fenetre}
    </>
  );
}
