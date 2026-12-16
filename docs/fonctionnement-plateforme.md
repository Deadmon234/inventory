# Fonctionnement de PEEX Inventory

## Vue d’ensemble

PEEX Inventory gère le parc matériel de PEEX Exchange et les opérations qui s’y
rattachent : affectations, incidents, maintenances, utilisateurs, références,
notifications et rapports.

La plateforme est composée de trois parties :

- **Frontend** : application Next.js et React dans `frontend/`. Elle affiche les
  pages selon le rôle et communique avec l’API via le client défini dans
  `frontend/src/lib/api.ts`.
- **Backend** : API HTTP NestJS dans `backend/`. Les modules organisent les
  routes, les contrôles d’accès et les règles métier.
- **Base de données** : PostgreSQL, consulté par Prisma. Le modèle est décrit
  dans `backend/prisma/schema.prisma` et son historique dans
  `backend/prisma/migrations/`.

Pour repérer les notions objet, les routes frontend/backend, les jointures,
les sous-requêtes, les contraintes, les index et les migrations, consulter le
[guide de repérage technique](./guide-reperage-technique.md).

En développement, le frontend utilise le port `3000` et l’API le port `3001`
par défaut. La variable `NEXT_PUBLIC_API_URL` configure l’URL de l’API côté
frontend; `PORT` et `FRONTEND_URL` configurent le serveur backend.

## Cycle d’une requête

1. Une page frontend appelle l’API avec les filtres ou les données du formulaire.
2. NestJS applique la validation globale : les champs inconnus sont refusés,
   les champs non utilisés sont retirés et les types sont transformés.
3. Les routes privées vérifient le JWT Bearer. Le guard recharge aussi le compte
   en base et vérifie qu’il est actif, non supprimé et que sa version de jeton
   est toujours valide.
4. Le guard de rôles applique les droits déclarés sur la route. `ADMIN` possède
   l’accès global; les autres rôles restent soumis aux permissions de leur
   domaine.
5. Le contrôleur transmet la requête au service métier, qui vérifie les règles
   métier et lit ou modifie les données avec Prisma.
6. La réponse JSON revient au frontend, qui actualise la page et signale les
   éventuelles erreurs.

Le point d’entrée est `backend/src/main.ts`; `backend/src/app.module.ts` assemble
les modules. `PrismaService` ouvre et ferme la connexion à la base avec le cycle
de vie NestJS.

## Domaines fonctionnels

| Domaine | Fonctionnement |
|---|---|
| Authentification | Connexion par mot de passe, JWT d’accès et cookie HttpOnly de renouvellement. Déconnexion, changement de rôle ou désactivation révoquent les sessions existantes. |
| Inventaire | Consultation, filtres, pagination, fiche, caractéristiques libres, création et modification réservées à ADMIN; archivage logique et restauration. Le code `PEEX-` est généré côté serveur. |
| Affectations | Attribution d’un équipement à un employé/stagiaire, département ou emplacement, puis restitution. Une affectation active est contrôlée pour éviter les doubles attributions. |
| Incidents | Déclaration, historique, attribution d’un technicien et transitions contrôlées. Le statut opérationnel de l’équipement est recalculé selon les incidents ouverts et maintenances en cours. |
| Maintenance | Planification, suivi, journalisation et clôture. Un technicien ne voit et ne modifie que ses interventions; ADMIN peut les consulter et les réattribuer. |
| Références | Gestion des catégories, départements, emplacements et profils employés/stagiaires. Les références inactives conservent leur historique. |
| Utilisateurs et paramètres | Administration des comptes et des paramètres globaux réservée à ADMIN. Le dernier compte ADMIN actif est protégé. |
| Tableau de bord et rapports | Agrégation des compteurs et activités. Les rapports peuvent être filtrés par dates, département, emplacement et catégorie. |
| Notifications | Notifications persistées par destinataire, marquage comme lu et rappels quotidiens de maintenance échue lorsque les options sont activées. Les messages de maintenance identifient l’intervention et son équipement par nom, code et référence. |
| Corbeille | Suppression logique des enregistrements pris en charge, restauration et purge définitive réservée à ADMIN. Les relations et les permissions métier sont vérifiées. |
| E-mails | Les messages sont enregistrés dans `EmailOutbox`, puis envoyés par un worker SMTP avec tentatives différées. Sans SMTP configuré, ils restent en attente. |

Les contrôles d’accès principaux sont déclarés dans les contrôleurs avec les
guards et les rôles. Les règles plus fines — par exemple les transitions de
statut, l’accès d’un technicien à ses seules interventions ou la protection du
dernier administrateur — sont appliquées dans les services.

## Données et cohérence

Les UUID identifient les enregistrements. Les tables métier sont reliées par des
clés étrangères et les opérations sensibles utilisent des transactions Prisma.
Les incidents, changements de statut, affectations de techniciens et autres
événements suivis sont conservés dans `AuditLog`.

Plusieurs entités utilisent `deletedAt` : leur mise à la corbeille les masque des
listes actives sans effacer immédiatement leurs liens ou leur historique. Les
statuts `active` des références sont distincts de cette suppression logique :
désactiver une référence la conserve, tandis que la corbeille la retire des
parcours courants.

Les migrations Prisma font évoluer le schéma. Les environnements doivent
appliquer les migrations du dépôt avant d’utiliser les fonctions qui en
dépendent. Le seed initialise les rôles et peut créer le premier administrateur
si les variables de bootstrap requises sont configurées.

## Rôles principaux

- `ADMIN` : administration globale, comptes, références, paramètres et actions
  réservées.
- `RESPONSABLE` et `SUPERVISEUR` : tableau de bord, rapports et opérations
  autorisées sur les affectations.
- `AGENT` : consultation et gestion des affectations autorisées.
- `TECHNICIEN` : traitement des incidents qui lui sont attribués et gestion de
  ses interventions de maintenance.

Les rôles ne remplacent pas les règles métier : par exemple, un technicien ne
peut changer que le statut d’un incident qui lui est attribué.

## Notifications et envoi de courriels

Les services métier créent les notifications et les lignes de file e-mail dans
la transaction associée à l’événement. Le worker de `backend/src/email/`
réclame ensuite les messages à envoyer et planifie les nouvelles tentatives en
cas d’échec. La livraison nécessite `SMTP_HOST` et `MAIL_FROM`; les autres
paramètres SMTP sont détaillés dans
[`smtp-configuration.md`](./smtp-configuration.md). Les valeurs et secrets
doivent rester dans les fichiers d’environnement locaux ou dans la
configuration du déploiement.

## Lancer l’application en local

1. Créer les fichiers d’environnement locaux à partir des exemples fournis dans
   `backend/` et `frontend/`, sans enregistrer leurs valeurs dans le dépôt.
2. Configurer `DATABASE_URL`, puis installer les dépendances dans chaque module.
3. Dans `backend/`, générer le client Prisma, appliquer les migrations, exécuter
   le seed si nécessaire et lancer `npm run start:dev`.
4. Dans `frontend/`, lancer `npm run dev`.

Les scripts et prérequis détaillés se trouvent dans [le contexte du projet](./project-context.md)
et dans les fichiers `package.json` des deux modules. Les tests e2e backend
nécessitent PostgreSQL configuré et migré.

## Limites connues

- La connexion Google n’est pas activée; la connexion disponible est celle par
  mot de passe.
- L’envoi des e-mails dépend d’une configuration SMTP valide.
- La plateforme ne reçoit ni ne traite les réponses aux e-mails.
- La route backend `GET /` reste l’exemple NestJS et renvoie `Hello World!`.

Pour les détails des fonctionnalités présentes, des routes API et des
validations déjà effectuées, consulter [`project-context.md`](./project-context.md)
et [`api-contract.md`](./api-contract.md).
