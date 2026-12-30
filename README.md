# CompNum

Application de révision en français pour la L1 Économie-Gestion. Lire `AGENTS.md` et `PROJECT_SPEC.md` avant de développer.

## Démarrage local

Avec Node.js 24 et npm, depuis le dossier CompNum sous PowerShell.

```powershell
npm.cmd ci
npm.cmd run dev
```

Ouvrir [CompNum en local](http://localhost:3000). Quand Supabase Auth est configuré, la connexion ouvre l’accès aux révisions et à la progression personnelle. L’inscription et la récupération du mot de passe ont chacune leur écran. Le démarrage sans configuration Supabase permet d’essayer l’entraînement, l’examen blanc et la révision non notée en invité. Les réponses d’un examen sont enregistrées à sa remise.

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run typecheck
```

Les tests incluent la validation de la banque V2 et l’exécution locale des migrations avec PostgreSQL embarqué. Les tests intégrés sur Supabase Dev ont validé la connexion, les sessions, l’isolation des comptes et l’administration de la banque. Vérifier la réception des e-mails de confirmation et de récupération avant la mise en production.

## Configuration Supabase Dev

1. Copier `.env.example` dans `.env.local`. Renseigner `NEXT_PUBLIC_SUPABASE_URL` avec l’URL Dev, `NEXT_PUBLIC_SUPABASE_ANON_KEY` avec sa clé publique et `SUPABASE_SECRET_KEY` avec une clé **Secret** créée dans **Project Settings → API Keys** du projet Dev. Conserver cette dernière uniquement dans la configuration serveur.
2. Appliquer les fichiers de `supabase/migrations/` dans l’ordre sur Dev. Les exécuter une fois chacun via le SQL Editor ou un CLI Supabase relié au bon projet. Le fichier `supabase/001_initial.sql` est le prototype livré à l’origine et les nouvelles migrations sont autonomes.
3. Dans Supabase Auth, autoriser `http://localhost:3000/auth/callback` pour la confirmation et la récupération de compte. Configurer l’URL de site selon l’environnement.
4. Créer le compte du propriétaire via Supabase Auth, relever son UUID et l’ajouter depuis le SQL Editor à `public.compnum_admins` avec `insert into public.compnum_admins (user_id) values ('UUID_DU_COMPTE');`.
5. Se connecter dans CompNum, ouvrir **Compte → Administration** et initialiser la banque V2 de référence. Elle conserve les IDs fournis pour la banque de référence. Les imports de nouvelles questions utilisent la séquence PostgreSQL.

## Git et déploiement

La branche `dev` sert au développement et `main` reçoit les versions validées. Le propriétaire pousse les branches sur le dépôt GitHub configuré comme `origin`.

### Première mise en ligne

1. Préparer Supabase Prod. Sur une base neuve, appliquer les migrations dans l’ordre et initialiser la banque de référence. Sur une base CompNum existante, appliquer uniquement les migrations manquantes et utiliser l’import versionné. Créer le compte administrateur Prod uniquement si l’interface d’administration est nécessaire.
2. Dans Vercel, connecter le dépôt GitHub, utiliser Next.js, sélectionner Node.js 24 et définir `main` comme branche Production. Renseigner les variables avant le déploiement.

| Variable Vercel | Production | Preview |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL Supabase Prod | URL Supabase Dev |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clé publique Prod | Clé publique Dev |
| `SUPABASE_SECRET_KEY` | Clé serveur Prod | Clé serveur Dev |
| `COMPNUM_SITE_URL` | URL HTTPS publique de CompNum, sans barre finale | URL Preview stable et autorisée, ou laisser vide pour utiliser l’URL Vercel |

3. Dans Supabase Prod, définir l’URL HTTPS publique comme **Site URL** et autoriser la même URL suivie de `/auth/callback` dans **Redirect URLs**. Garder la confirmation d’adresse activée. Configurer un expéditeur SMTP ou un Send Email Hook pour les inscriptions publiques. L’expéditeur Supabase par défaut est réservé aux adresses de l’équipe.
4. Le propriétaire pousse `main`. Si le dépôt vient d’être créé, il peut ensuite l’importer dans Vercel et y définir directement les variables Production. Une modification de variables sur un déploiement existant nécessite un redéploiement.
5. Vérifier la connexion, la confirmation et la récupération par e-mail sur l’URL publique. Supabase Dev et Supabase Prod ont des comptes et des progressions séparés. Les utilisateurs créent leur compte sur le site public.

Le compte de connexion PostgreSQL sert aux opérations de base de données. Le site Vercel utilise les trois variables Supabase du tableau.

## Banque de questions

La référence est `data/questions.json`. La banque contient 150 questions, dont 23 annales et 127 questions d’entraînement. Les 144 questions notées sont éligibles à l’examen blanc de 60 questions et les 6 autres restent en révision non notée. Le score compare exactement l’ensemble des choix aux réponses proposées. Les questions 3, 12 et 20 ont été relues à partir des fiches de cours et de références techniques ou pédagogiques. Leurs énoncés et leurs options restent ceux des annales.

## Apparence

Le menu **Apparence**, en haut à droite, permet de choisir **Clair**, **Sombre** ou **Système**. Le navigateur mémorise ce choix. Sur l’accueil, les cartes des thèmes s’affichent sur une à trois colonnes selon la largeur de l’écran.
