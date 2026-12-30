# Instructions permanentes — CompNum

## Mission
Livrer rapidement une application de révision L1 Économie-Gestion en français, utilisable sur téléphone et PC. Lire PROJECT_SPEC.md avant de modifier le code. Le propriétaire travaille sous Windows dans `C:\Users\Gérardo\Documents\ChatGPT\Elfleda\CompNum`.

## Méthode
- Inspecter les fichiers et `git status` avant toute modification. Le prototype existant n'est pas une application terminée.
- Initialiser Git avec `git init -b main` si absent ; premier commit du socle sur main, puis `git switch -c dev`. Si Git existe, préserver son historique et vérifier les branches. Développer sur dev, commits petits et explicites après vérifications. Ne pas écraser le travail existant.
- Remote prévu : https://github.com/gerardoamzvi/CompNum (public). Le propriétaire effectue les push ; ne pas pousser, fusionner en production ni déployer sans accord. Main = version validée ; dev = tests.
- Utiliser Next.js, TypeScript, Supabase PostgreSQL/Auth, Vercel ; Tailwind CSS et Lucide pour l'interface. Pas de Docker, Prisma, Firebase, serveur dédié ou domaine payant. Préférer des dépendances peu nombreuses et versions maintenues.
- Tester réellement : installation, typecheck, lint si configuré, tests unitaires (correction, tirage, import, statistiques), build, puis parcours intégrés sur Supabase Dev. Rapporter les résultats et les blocages ; ne jamais annoncer un test non exécuté.
- Mettre à jour README et CHANGELOG à chaque étape significative. Demander uniquement les accès nécessaires au moment opportun ; ne pas demander de secrets dans le chat.

## Données et sécurité
- `data/questions.json` est la banque V2 de référence. Ne pas réécrire les questions ni inventer de corrections. Conserver ID, options, explications, rappels, références et statut de correction. Ne pas déplacer la banque dans public/ ni importer les corrections dans un composant client avant réponse.
- IDs numériques globaux, permanents, jamais réutilisés ; allocation transactionnelle par séquence PostgreSQL. Préserver les historiques et versions.
- Supabase Auth uniquement ; aucun mot de passe codé en dur. Rôle admin attribué côté serveur, jamais via métadonnées modifiables par l'utilisateur. RLS et autorisations explicites ; accès aux résultats personnels uniquement. Vérifier les droits sur chaque endpoint et calculer la note côté serveur. Les réponses publiques dans GitHub sont acceptées : pas d'anti-triche, mais aucune donnée personnelle ni clé secrète dans Git.
- Dev local et Vercel Preview utilisent Supabase Dev ; main/Production utilise Supabase Prod. Ne jamais tester avec les données de production. Les migrations sont versionnées et appliquées d'abord en Dev. Aucun secret dans le dépôt, les logs ou les variables NEXT_PUBLIC_ (sauf URL et clé publique Supabase).
