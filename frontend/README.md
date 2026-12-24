# RADIMF — front-end

Site public et espaces (bénéficiaire, agent, administrateur) de la plateforme d'accompagnement RADIMF.
Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4. Aucune autre librairie.

## Commandes

```bash
npm run dev       # serveur de développement : http://localhost:3000
npm run build     # build de production
npm run lint      # ESLint
npm run test:e2e  # tests Playwright (Chrome installé sur le poste) ; lance son site, son API et la base « radimf_test »
```

## Organisation

| Dossier | Contenu |
|---|---|
| `app/` | Pages et routes (`(site)/` : site public et espaces), métadonnées, page de maintenance |
| `components/` | Composants par domaine (`ui/` communs, `admin/`, `ateliers/`, `dossiers/`…) |
| `lib/` | Données et règles métier ; données fictives tant que l'API n'est pas branchée (`TODO : API`) |
| `styles/` | Une feuille par partie, règles écrites avec `@apply` ; `theme.css` : charte graphique |
| `tests/` | Scénarios Playwright, dont l'audit d'accessibilité |

## Règles du projet

- Tailwind uniquement via `@apply` dans les feuilles de style, jamais dans le JSX ; aucune valeur arbitraire `[…]` : les valeurs vont dans le thème.
- Charte : vert `#244B3C`, sable `#D1A477`.
- Mode clair / sombre (`styles/sombre.css`) : utiliser les couleurs par rôle — `surface` (cartes, champs), `titre` (texte vert), `sur-vert` (crème sur fond vert), `erreur` — jamais `bg-white` ni `text-vert` ; la variante `dark:` pour un réglage propre à un composant.
- Noms explicites, en anglais, avec les mêmes mots que le back (`beneficiary`, `appointment`, `caseFile`…) ; textes affichés, adresses des pages et commentaires en français ; pas de code inutilisé. Les parties pas encore branchées sur l'API ont encore des noms français.
- Listes datées : du plus récent (à venir : du plus proche), bouton de tri, pagination — via `useListe`.
- Actions sensibles (annuler, supprimer, désactiver…) : confirmation avec case à cocher — via `useConfirmation`, `FenetreConfirmation`, `BoutonRetirer`.
- Envois aux bénéficiaires : par e-mail uniquement.

## Variables d'environnement

| Variable | Rôle |
|---|---|
| `SITE_URL` | Adresse publique du site (SEO, plan du site) ; `http://localhost:3000` par défaut |
| `API_URL` | Adresse de l'API, sur la même machine (`http://localhost:3001` par défaut) |
| `MAINTENANCE=1` | Affiche la page de maintenance (HTTP 503), sauf pour les administrateurs connectés |
| `MAINTENANCE_RETOUR` | Facultatif : retour prévu affiché sur la page de maintenance (« lundi vers 14 h ») |
