# Documentation de l'API backend

Cette documentation décrit le backend fourni pour le cas pratique Stolos. Elle distingue l'API du serveur des écrans du projet : une route peut exister même si son écran n'est pas encore terminé.

## 1. Vue d'ensemble

- **Serveur local** : `http://localhost:3000`
- **Authentification** : Better Auth, avec Prisma et PostgreSQL.
- **Routes d'authentification** : `/api/auth/*`, prises en charge par [la route Better Auth](./src/app/api/auth/%5B...all%5D/route.ts) et [sa configuration](./src/lib/auth.ts).
- **Client à utiliser dans les écrans** : [authClient](./src/lib/auth-client.ts).
- **Données des cartes** : `GET /api/companies`.

Les appels `POST` utilisent des données JSON. Pour l'authentification, le navigateur conserve les cookies envoyés par le serveur : il faut les garder pendant toute la connexion, y compris entre la saisie du mot de passe et la vérification MFA. `authClient` gère les appels depuis l'application ; ne pas enregistrer les mots de passe ou les codes dans le stockage du navigateur.

### Lire une réponse du client

Les exemples ci-dessous utilisent `authClient`. Une réponse contient `data` en cas de succès ou `error` en cas d'échec :

```ts
const { data, error } = await authClient.signIn.email({
  email: "app@example.com",
  password: "Stolos-Test-2026",
});

if (error) {
  // error.status, error.code et error.message décrivent l'échec.
}
```

Cette forme `{ data, error }` est celle du client Better Auth ; ce n'est pas une garantie sur la forme JSON brute d'une réponse HTTP.

## 2. Comptes et outils de test

| Compte | Mot de passe | Vérification après le mot de passe |
|---|---|---|
| `none@example.com` | `Stolos-Test-2026` | Aucune |
| `app@example.com` | `Stolos-Test-2026` | Application d'authentification |
| `both@example.com` | `Stolos-Test-2026` | Application ou courriel |
| `email@example.com` | `Stolos-Test-2026` | Courriel |

Ouvrir [la page de codes en français](http://localhost:3000/fr/code) ou [en anglais](http://localhost:3000/en/code) pour lire les codes des comptes de test, les codes de récupération et les liens de réinitialisation. Cette page est un **outil de développement**, pas une API ni un écran de connexion à reproduire.

Le backend ne transmet pas réellement de courriel : les codes et les liens sont enregistrés en base dans `DevMail`, puis affichés sur cette page. Le code de l'application change toutes les 30 secondes. Un code de récupération n'est utilisable qu'une fois.

> La page de codes expose des informations sensibles de test. Elle ne doit pas être rendue accessible en production.

## 3. Inscription et connexion

### Inscription

**`POST /api/auth/sign-up/email`**

Crée un compte avec un nom, une adresse et un mot de passe d'au moins 8 caractères. En cas de succès, Better Auth connecte l'utilisateur. Dans l'interface actuelle, l'adresse sert aussi de nom technique.

```ts
const { data, error } = await authClient.signUp.email({
  name: "personne@example.com",
  email: "personne@example.com",
  password: "un-mot-de-passe",
});
```

L'erreur `USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL` indique que l'adresse est déjà utilisée.

### Connexion

**`POST /api/auth/sign-in/email`**

```ts
const { data, error } = await authClient.signIn.email({
  email: "app@example.com",
  password: "Stolos-Test-2026",
});
```

- Mot de passe incorrect : `INVALID_EMAIL_OR_PASSWORD`.
- Sans MFA : la connexion crée une session.
- Avec MFA : la réponse contient `twoFactorRedirect: true` et `twoFactorMethods`. La session complète n'est créée qu'après validation du second facteur.

Les méthodes possibles sont `totp` pour l'application et `otp` pour le courriel. La configuration du projet retire `otp` de la liste quand le compte n'a pas activé la méthode courriel. L'interface doit donc utiliser la liste reçue au lieu de supposer que toutes les méthodes sont disponibles.

## 4. Vérification en deux étapes (MFA)

Une tentative de connexion MFA reste valide pendant **10 minutes**. Si elle expire ou si le cookie de vérification est invalide, le serveur peut renvoyer `INVALID_TWO_FACTOR_COOKIE` : il faut recommencer la connexion.

### Code de l'application

**`POST /api/auth/two-factor/verify-totp`**

Après la connexion avec un compte qui propose `totp`, vérifier les six chiffres :

```ts
const { data, error } = await authClient.twoFactor.verifyTotp({
  code: "123456",
});
```

Un code incorrect renvoie notamment `INVALID_CODE`. Un succès termine la connexion et crée la session.

### Envoi d'un code par courriel

**`POST /api/auth/two-factor/send-otp`**

```ts
const { data, error } = await authClient.twoFactor.sendOtp();
```

Sur succès, le serveur répond avec `status: true`. Le code comporte six chiffres et expire au bout de **3 minutes**. Un nouvel envoi invalide le code précédent. Le serveur limite les demandes à une par **30 secondes** ; l'interface doit également afficher cette attente avant de proposer un renvoi.

### Vérification du code courriel

**`POST /api/auth/two-factor/verify-otp`**

```ts
const { data, error } = await authClient.twoFactor.verifyOtp({
  code: "123456",
});
```

Un code erroné peut produire `INVALID_CODE` ; un code expiré peut produire `OTP_HAS_EXPIRED`. Après succès, la session est créée.

### Code de récupération

**`POST /api/auth/two-factor/verify-backup-code`**

```ts
const { data, error } = await authClient.twoFactor.verifyBackupCode({
  code: "code-de-recuperation",
});
```

Le code remplace le code d'application ou de courriel et ne peut servir qu'une fois. Une valeur incorrecte ou déjà utilisée peut renvoyer `INVALID_BACKUP_CODE`.

### Quel écran afficher ?

1. `totp` seul : écran de code de l'application.
2. `totp` et `otp` : écran de code de l'application avec option d'envoi par courriel.
3. `otp` seul, ou choix du courriel : écran de code courriel et renvoi.
4. Depuis ces écrans : possibilité d'utiliser un code de récupération.

Ces choix reposent sur la réponse du serveur ; les maquettes représentent des états de l'interface, pas nécessairement des URL différentes.

## 5. Mot de passe oublié

### Demander un lien

**`POST /api/auth/request-password-reset`**

```ts
const { data, error } = await authClient.requestPasswordReset({
  email: "app@example.com",
  redirectTo: "/fr/reset-password",
});
```

`redirectTo` est l'adresse de l'écran frontend à ouvrir après le lien ; l'exemple ci-dessus suppose qu'un tel écran a été créé. Pour ne pas révéler si le compte existe, le serveur renvoie le même message de succès dans les deux cas. Un nouveau lien invalide les liens précédents pour le compte. La demande est limitée à une toutes les 30 secondes.

### Ouvrir le lien

**`GET /api/auth/reset-password/:token?callbackURL=...`**

Le lien visible sur `/fr/code` passe par cette route. Si le jeton est valide, elle redirige vers l'adresse demandée avec `?token=...` ; sinon, elle redirige avec `?error=INVALID_TOKEN`. Le jeton expire après une heure.

### Définir le nouveau mot de passe

**`POST /api/auth/reset-password`**

```ts
const { data, error } = await authClient.resetPassword({
  newPassword: "nouveau-mot-de-passe",
  token: "jeton-recu-dans-l-url",
});
```

En cas de succès, le jeton est consommé. Un jeton invalide, expiré ou déjà utilisé renvoie `INVALID_TOKEN`. Le nouveau mot de passe doit comporter au moins 8 caractères.

## 6. Session et déconnexion

### Lire la session

**`GET /api/auth/get-session`**

```ts
const { data, error } = await authClient.getSession();
```

Une session active contient notamment `session` et `user`. Sans session active, le résultat est `null`. Dans un composant React, `authClient.useSession()` permet également de suivre l'état de la session.

### Se déconnecter

**`POST /api/auth/sign-out`**

```ts
const { error } = await authClient.signOut();
```

Sur succès, la session courante est supprimée et son cookie est effacé. L'interface peut ensuite rediriger vers la connexion.

## 7. Entreprises

**`GET /api/companies`**

Retourne un tableau de trois exemples Doctolib utilisés pour les cartes de fond. Il s'agit de données de démonstration, pas d'une base d'entreprises réelle.

Chaque objet contient :

| Champ | Type | Description |
|---|---|---|
| `id` | chaîne | Identifiant de l'exemple |
| `name` | chaîne | Nom de l'entreprise |
| `logo` | chaîne | Chemin de l'image du logo |
| `backgroundLogo` | chaîne | Chemin de l'image de fond |
| `logoBackgroundColor` | chaîne | Couleur hexadécimale |
| `description` | objet | Textes `fr` et `en` |
| `sectors` | tableau de chaînes | Secteurs de l'entreprise |
| `status` | chaîne | Statut : `ACTIVE`, `CLOSED`, `ACQUIRED` ou `INACTIVE` |

Les trois exemples actuels ont respectivement les statuts `CLOSED`, `ACTIVE` et `ACQUIRED`. Les chemins d'images sont générés par Next.js et peuvent changer après une compilation.

## 8. Erreurs et limitations

| Cas | Statut courant | Code / traitement |
|---|---:|---|
| Identifiants incorrects | 401 | `INVALID_EMAIL_OR_PASSWORD` |
| Adresse déjà utilisée | 422 | `USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL` |
| Code MFA incorrect | 401 | `INVALID_CODE` |
| Code courriel expiré ou introuvable | 400 | `OTP_HAS_EXPIRED` |
| Code de récupération incorrect | Selon la réponse | `INVALID_BACKUP_CODE` |
| Tentative MFA expirée ou cookie invalide | 401 | `INVALID_TWO_FACTOR_COOKIE` |
| Jeton de réinitialisation invalide | 400 | `INVALID_TOKEN` |
| Trop de requêtes | 429 | Lire `X-Retry-After` si présent |

La connexion est limitée à **3 tentatives par 10 secondes**. Les demandes de code courriel et de lien de réinitialisation sont limitées à **1 par 30 secondes**. D'autres erreurs ou limitations peuvent être renvoyées par Better Auth : prévoir aussi un message générique sans considérer toute erreur comme un code incorrect.

## 9. Autres routes Better Auth

En plus des routes nécessaires au cas pratique détaillées ci-dessus, la version installée de Better Auth déclare les routes suivantes sous `/api/auth`. Leur présence ne signifie pas que tous les parcours sont configurés ou utilisés dans l'interface ; certaines nécessitent une session, une option activée ou un fournisseur externe.

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/ok`, `/error` | Réponses utilitaires et erreur |
| POST | `/verify-password` | Vérifier le mot de passe |
| GET | `/list-sessions` | Lister les sessions |
| POST | `/revoke-session`, `/revoke-sessions`, `/revoke-other-sessions` | Révoquer une ou plusieurs sessions |
| POST | `/update-session`, `/update-user`, `/change-password` | Mettre à jour la session, l'utilisateur ou le mot de passe |
| POST | `/change-email`, `/delete-user` | Changement d'adresse ou suppression, selon configuration |
| GET | `/delete-user/callback` | Retour du parcours de suppression |
| POST | `/send-verification-email` | Demander la vérification de l'adresse, si configurée |
| GET | `/verify-email` | Vérifier une adresse |
| GET | `/list-accounts`, `/account-info` | Consulter les comptes liés |
| POST | `/sign-in/social`, `/link-social`, `/unlink-account` | Connexion et liaison de comptes externes |
| GET, POST | `/callback/:id` | Retour d'un fournisseur externe |
| POST | `/get-access-token`, `/refresh-token` | Gestion de jetons de fournisseur externe |
| POST | `/two-factor/enable`, `/two-factor/disable` | Activer ou désactiver la MFA |
| POST | `/two-factor/get-totp-uri` | Obtenir l'URI de configuration TOTP |
| POST | `/two-factor/generate-backup-codes` | Régénérer les codes de récupération |

Le projet ne configure pas de fournisseur de connexion sociale ni d'expéditeur de courriels de vérification. La création des comptes MFA de test est faite par le [script de seed](./prisma/seed.ts), pas par un écran d'activation. Pour les paramètres détaillés de ces routes supplémentaires, consulter les types de la version installée de Better Auth et sa documentation officielle avant de les utiliser.
