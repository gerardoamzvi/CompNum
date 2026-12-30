# CompNum
Application de révision L1 Économie-Gestion — Next.js / Supabase / Vercel.

Lire `AGENTS.md` et `PROJECT_SPEC.md` avant de développer. Le dossier contient un prototype, pas encore une application de production.

## Démarrage local (PowerShell)
Ouvrir ce dossier dans Codex local. Vérifier Git et Node.js (LTS compatible avec Next.js), puis :

```powershell
npm install
npm run dev
```

Ouvrir http://localhost:3000. Le build doit être vérifié avec `npm run build`. Aucun résultat de build n'est revendiqué à ce stade.

## Git
Si aucun dépôt n'existe :

```powershell
git init -b main
git add .
git commit -m "Initialisation du socle CompNum"
git switch -c dev
git remote add origin https://github.com/gerardoamzvi/CompNum.git
```

Si le remote existe ou si le dépôt distant contient des commits, inspecter avant de continuer. Ne pas forcer de push. Le propriétaire poussera les branches (`git push -u origin main` et `git push -u origin dev`) après validation.

## Supabase et Vercel
Copier `.env.example` vers `.env.local` et renseigner les valeurs du projet Dev lorsque l'intégration sera prête. Ne jamais committer ce fichier. Le code d'authentification et les migrations complètes restent à développer. Utiliser les clés publiques Supabase pour le client et une clé secrète uniquement côté serveur si nécessaire. Appliquer les migrations en Dev avant Prod ; importer la banque V2 de façon idempotente et transactionnelle. Dans Vercel, importer le dépôt, choisir main comme branche Production et définir les variables Preview (Dev) et Production (Prod) séparément. Configurer les redirections Supabase Auth après obtention des URL. Ne pas exposer les clés secrètes dans les logs ou le chat.

## Fichiers
- `app/` : prototype d'interface.
- `data/questions.json` : banque V2 de référence.
- `supabase/001_initial.sql` : schéma initial incomplet, à compléter.
- `AGENTS.md` : consignes permanentes Codex.
- `PROJECT_SPEC.md` : contexte et cahier des charges.
- `CHANGELOG.md` : suivi des évolutions.

## Parcours en développement
Le parcours invité permet de réviser dès le démarrage local. Les comptes et le suivi personnel requièrent Supabase Dev. La migration `supabase/migrations/202612300001_quiz_sessions.sql` crée l’historique, accessible via le serveur CompNum. Lance `npm test` pour les tests unitaires.
