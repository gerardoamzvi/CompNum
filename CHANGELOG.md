# Historique

## 0.1.0 — socle existant, non validé
- Prototype d'accueil Next.js, styles et affichage des thèmes.
- Banque V2 de 120 questions intégrée ; schéma SQL initial.
- Authentification, moteur QCM, statistiques, administration, tests et déploiement non terminés.

## 2026-12-30 — transfert vers Codex local
- Ajout des consignes AGENTS.md et du cahier des charges PROJECT_SPEC.md.
- README actualisé pour Git, Supabase Dev/Prod et Vercel.
- Aucun changement fonctionnel, aucun commit ni test de compilation effectué lors de ce transfert.

## 0.2.0 — moteur et comptes
- Entraînement invité, examen blanc de 60 questions et révision non notée.
- Correction côté serveur, statistiques et historique pour les comptes configurés.
- Connexion, inscription et récupération du mot de passe via Supabase Auth.

## 0.2.1 — administration de la banque
- Liste filtrable, activation et désactivation des questions, aperçu et validation des imports JSON V2.
- Import atomique avec attribution des nouveaux ID par PostgreSQL et conservation des versions.
- Liste des comptes dans l’espace administrateur protégé par Supabase.
- Tests locaux des migrations et vérification navigateur de l’entraînement, de l’examen et de la révision non notée.

## 2026-12-30 — validation Supabase Dev
- Deux migrations appliquées sur Dev et banque V2 initialisée avec les 120 ID et versions de référence.
- Vérification intégrée de la connexion, de la reprise, de la remise de l’examen, de la progression, de l’isolation des comptes et des droits d’administration.
- Nettoyage des comptes jetables, de leurs sessions et du rôle administrateur temporaire.
- La réception des e-mails de confirmation et de récupération reste à vérifier avec une boîte de test.

## Apparence
- Accueil inspiré de la liste de paquets d’Anki, avec une palette neutre et des compteurs alignés à droite.
- Choix entre thème clair, sombre ou système, mémorisé par le navigateur.
- Fonds unis en blanc ou noir, navigation mate et boutons arrondis inspirés de Spotify et d’Apple.

## Parcours de connexion
- Accueil et quiz accessibles après connexion lorsque Supabase Auth est configuré.
- Un seul formulaire par écran pour la connexion, la création de compte et la récupération du mot de passe.
- Après l’inscription, un écran dédié invite à confirmer l’adresse e-mail.

## Accueil adaptatif
- Les thèmes s’affichent en cartes sur une à trois colonnes, avec un compteur de progression sur la ligne du titre.
- Le choix d’apparence est aligné sur le coin supérieur droit de la fenêtre.

## Relecture des annales
- Les questions 3, 12 et 20 passent en version 2 et entrent dans le score après vérification de leur correction proposée.
- La banque contient 114 questions notées et 6 questions encore à vérifier.

## Banque de 150 questions
- Ajout de 30 QCM d’entraînement sur huit thèmes à partir des fiches du cours, avec explication pour chaque option.
- La banque atteint 150 questions, dont 144 notées. La taille proposée en entraînement suit le nombre de questions actives de la banque.

## Révision par thème et contraste
- Dans un thème, l’entraînement propose d’abord les questions inédites, puis les questions déjà tentées en suivant l’ordre de leurs ID dans chaque groupe. Le filtre « Questions inédites » permet de faire uniquement les nouvelles.
- Fond blanc dans les quiz et bordures renforcées en thème clair.
