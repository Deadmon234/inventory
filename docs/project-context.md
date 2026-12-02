# PEEX Inventory — contexte de reprise

> **État vérifié le 1er décembre 2026.** Ce document décrit le code présent dans le dépôt, pas uniquement les fonctionnalités prévues. Les éléments en cours de conception ou absents du code sont signalés comme tels.
>
> **Pour une nouvelle conversation ChatGPT :** joindre ou coller ce document, puis indiquer la modification souhaitée. Vérifier le code source lié avant toute décision technique, car ce récapitulatif peut prendre du retard entre deux mises à jour.

## 1. Objectif et architecture

PEEX Inventory est une application de gestion du patrimoine matériel de PEEX Exchange. Le dépôt contient trois parties :

- **Frontend** : Next.js avec React et TypeScript, dans `frontend/`.
- **Backend** : API NestJS avec TypeScript, dans `backend/`.
- **Base de données** : PostgreSQL, accès via Prisma. Le schéma Prisma et ses migrations sont dans `backend/prisma/`; un script SQL de référence est dans `database/schema.sql`.

En local, les ports configurés par défaut sont `3000` (frontend) et `3001` (API). La documentation des contrats est dans [`docs/api-contract.md`](./api-contract.md) et les modèles métier sont dans [`docs/uml/`](./uml/README.md).

Versions principales déclarées dans les manifestes : Next.js `16.4.6`, React `19.3.0`, NestJS `12`, Prisma `6.19.3`, TypeScript `5` côté frontend et `6` côté backend. Le backend est configuré en modules ES (`"type": "module"`).

## 2. État fonctionnel réel

### Frontend

- Le menu et l’accès direct aux pages sont filtrés selon le rôle actif : tableau de bord et rapports (ADMIN, RESPONSABLE, SUPERVISEUR), inventaire et incidents (tous), affectations (ADMIN, RESPONSABLE, SUPERVISEUR, AGENT), maintenance (ADMIN, TECHNICIEN), notifications (tous les rôles connectés), gestion des utilisateurs/références/paramètres (ADMIN), aide et profil (tous les rôles connectés). Sur mobile, un bouton ouvre/ferme la navigation complète, toujours filtrée selon le rôle. Une page interdite n’affiche pas son contenu et propose un retour vers l’espace autorisé.
- Après connexion, ADMIN, RESPONSABLE et SUPERVISEUR arrivent au tableau de bord, AGENT aux affectations et TECHNICIEN à la maintenance. Le menu secondaire n’affiche que les sections permises au rôle.
- La page Inventaire est connectée à l’API protégée : liste paginée, recherche, filtres et indicateurs sont chargés depuis PostgreSQL. Tous les utilisateurs authentifiés peuvent consulter les détails d’un équipement et les archives depuis le bouton « Voir les archives ». Les administrateurs peuvent créer, modifier, archiver et désarchiver un équipement sans supprimer son historique.
- La page `/login` utilise `POST /api/auth/login` et redirige chaque rôle vers son espace initial. Le JWT et les informations publiques de l’utilisateur sont conservés dans `sessionStorage` et supprimés à la fermeture de l’onglet. Toute réponse API `401` avec un jeton de session efface la session locale, notamment quand un rôle change et que le serveur révoque l’ancien jeton. Le profil utilise les informations de cette session et permet la déconnexion via l’API.
- Les pages `/forgot-password` et `/reset-password` permettent de demander un lien de réinitialisation envoyé par e-mail et de définir un nouveau mot de passe; le lien est à usage unique et expire après 30 minutes.
- La page Affectations est reliée à l’API : liste paginée, filtres, résumé, création et restitution sont disponibles pour les rôles autorisés.
- La page Incidents est reliée à l’API : liste, filtres, indicateurs, déclaration, fiche détaillée, historique, attribution du technicien et évolution du statut sont disponibles selon les rôles.
- La page Maintenance est reliée à l’API : planification, liste/recherche/filtres, fiche et historique, édition, démarrage, clôture, annulation et réattribution sont disponibles. Les administrateurs voient toutes les interventions; un technicien ne voit et ne modifie que les siennes.
- Le tableau de bord `/` charge les compteurs d’inventaire, d’affectations, d’incidents et de maintenance, les maintenances échues, les notifications non lues de l’utilisateur, les équipements récemment modifiés et les activités récentes depuis l’API. Le compteur de notifications ouvre `/notifications`. Sans session, les pages protégées affichent un écran d’accès avec les modules de la plateforme et un bouton de connexion, à la place du contenu.
- La page `/reports` affiche les agrégats de l’API rapports avec filtres de période, département, emplacement et catégorie, puis permet d’exporter les données et filtres courants en CSV ou PDF. Elle est réservée à ADMIN, RESPONSABLE et SUPERVISEUR.
- La cloche du bandeau et la page `/notifications` listent les notifications de l’utilisateur courant et permettent de les marquer comme lues, une par une ou toutes ensemble. Les notifications nouvelles et rappels de maintenance sont aussi mis en file pour envoi par e-mail via SMTP.
- La page `/team` est le module des utilisateurs : recherche et filtre par rôle, pagination, création de comptes, attribution/modification des rôles et activation/désactivation. Le mot de passe initial est hashé côté serveur; les changements de rôle ou d’état révoquent les jetons existants. L’interface empêche la modification du compte courant.
- La page `/references` présente à l’ADMIN quatre rubriques — catégories, départements, emplacements et employés — avec recherche et filtre actif/inactif. La création et la modification se font dans une fenêtre modale, et l’activation ou la désactivation conserve l’historique. Le type est sélectionnable dans le formulaire de création; les codes/matricules sont générés automatiquement et conservés lors d’une modification.
- La page `/settings` charge les paramètres persistés; seul ADMIN peut les consulter et les modifier. Les valeurs sont le nom de l’organisation, l’e-mail de support, la devise, le fuseau horaire et deux options de notification.
- Les boutons d’action suivent les droits API : les équipements sont modifiables uniquement par ADMIN; les affectations le sont par ADMIN, RESPONSABLE, SUPERVISEUR et AGENT; les incidents peuvent être déclarés par tout rôle, mais traités par ADMIN ou le technicien responsable; la maintenance est réservée à ADMIN et TECHNICIEN, avec les interventions du technicien limitées à celles qui lui sont attribuées.
- Présentation responsive en CSS dans `frontend/src/app/globals.css`; langue et métadonnées dans `frontend/src/app/layout.tsx`; logo dans `frontend/public/peexit_logo.jpg`.
- Les fenêtres de formulaire des affectations, incidents et utilisateurs s’ouvrent en mode modal natif au-dessus de la barre latérale, avec un arrière-plan assombri et flouté.
- `NEXT_PUBLIC_API_URL` est défini dans `frontend/.env.example` et utilisé par le client API `frontend/src/lib/api.ts`.

### Backend

- L’application Nest démarre dans `backend/src/main.ts`, active la validation globale (`whitelist`, `forbidNonWhitelisted`, `transform`), CORS pour `FRONTEND_URL` et écoute sur `PORT` (3001 par défaut).
- Sous Windows, arrêter le processus Nest avant `npx prisma generate` pour libérer `query_engine-windows.dll.node`; cette génération ne nécessite pas de réinitialiser la base.
- Authentification réellement implémentée dans `backend/src/auth/` :
  - `POST /api/auth/login` : vérifie un utilisateur actif et son mot de passe bcrypt; renvoie un JWT Bearer de 15 minutes et les informations publiques de l’utilisateur.
  - `GET /api/auth/me` : exige un Bearer JWT valide.
  - `POST /api/auth/logout` : incrémente `tokenVersion`, révoquant les jetons déjà émis pour cet utilisateur; réponse 204.
  - `POST /api/auth/forgot-password` et `POST /api/auth/reset-password` : demandent un lien à usage unique, puis valident son empreinte et son expiration avant de changer le mot de passe et révoquer les sessions existantes.
  - Le guard relit l’utilisateur, son statut actif, son rôle et la version de jeton en base à chaque requête protégée.
- Gestion de l’inventaire implémentée dans `backend/src/equipments/` :
  - `GET /api/equipments` renvoie une liste paginée avec recherche et filtres, protégée par JWT.
  - `GET /api/equipments/filters` renvoie les catégories, départements et emplacements actifs.
  - `GET /api/equipments/summary` calcule les compteurs d’équipements actifs et d’affectations en base.
  - `GET /api/equipments/:id` renvoie le détail; `POST` crée et `PATCH` modifie un équipement. Ces écritures sont réservées au rôle `ADMIN`, valident les références actives et les valeurs métier.
  - `POST /api/equipments/:id/archive` archive sans suppression physique et refuse l’opération si une affectation est encore active.
  - `POST /api/equipments/:id/unarchive` rétablit le statut `ACTIVE`; cette action est réservée à `ADMIN`.
- Gestion des affectations implémentée dans `backend/src/assignments/` :
  - `GET /api/assignments` liste les affectations avec pagination, recherche, statut et équipement pour `ADMIN`, `RESPONSABLE`, `SUPERVISEUR` et `AGENT`.
  - `GET /api/assignments/filters` fournit les équipements disponibles et les références bénéficiaires actives aux mêmes rôles.
  - `GET /api/assignments/summary` fournit les compteurs total, actifs et restitués aux mêmes rôles.
  - `POST /api/assignments` crée une affectation active après validation du bénéficiaire, de l’équipement et de l’absence d’affectation courante.
  - `POST /api/assignments/:id/return` restitue une affectation active et vérifie que la date de restitution est postérieure à l’affectation.
- Gestion des incidents implémentée dans `backend/src/incidents/` :
  - `GET /api/incidents`, `/filters` et `/summary` fournissent la liste paginée, les filtres et les compteurs; `GET /:id` renvoie le détail, l’historique d’audit et les maintenances liées.
  - `POST /api/incidents` crée un incident à partir d’un équipement non archivé; le serveur génère sa référence et renseigne le déclarant.
  - `PATCH /:id/technician` attribue ou réattribue un technicien actif et est réservé à `ADMIN`.
  - `PATCH /:id/status` applique les transitions métier. `ADMIN` peut faire évoluer tout incident; `TECHNICIEN` ne peut faire évoluer que celui qui lui est attribué.
  - Les transitions sont `NEW → DIAGNOSIS → WAITING_PARTS ou RESOLVED`, `WAITING_PARTS → DIAGNOSIS ou RESOLVED`, puis `RESOLVED → CLOSED`. Les changements et commentaires sont consignés dans `AuditLog`; le statut opérationnel de l’équipement est synchronisé selon les incidents et maintenances ouverts.
- Gestion de la maintenance implémentée dans `backend/src/maintenance/` :
  - `GET /api/maintenance`, `/filters` et `/summary` fournissent les interventions paginées, les références actives et les indicateurs; `GET /:id` renvoie le détail et l’historique.
  - `POST /api/maintenance` planifie une intervention sur un équipement non archivé. L’administrateur choisit un technicien actif; le technicien qui crée une intervention est automatiquement responsable de celle-ci.
  - `PATCH /:id` permet de modifier les champs opérationnels et d’appliquer le cycle `PLANNED → IN_PROGRESS ou CANCELLED`, `IN_PROGRESS → COMPLETED ou CANCELLED`. Les états `COMPLETED` et `CANCELLED` sont terminaux.
  - `PATCH /:id/technician` permet à `ADMIN` de réattribuer une intervention non clôturée. Les évènements sont journalisés dans `AuditLog`; le statut opérationnel de l’équipement est synchronisé au démarrage, à la clôture et à l’annulation d’une intervention en cours.
- Tableau de bord implémenté dans `backend/src/dashboard/` : `GET /api/dashboard/summary` génère d'abord les rappels quotidiens de maintenance échue selon les paramètres, puis calcule les compteurs, les maintenances planifiées en retard et les notifications non lues de l'utilisateur courant, et renvoie les équipements récents et les activités issues des affectations, incidents et interventions.
- Notifications persistées implémentées dans `backend/src/notifications/` : publication dédupliquée sur les événements d'incidents et de maintenance, rappels quotidiens des maintenances échues, liste, compteur non lu et actions marquer comme lues. Les e-mails correspondants sont insérés de façon transactionnelle dans la file persistante `EmailOutbox`.
- Envoi d’e-mails SMTP implémenté dans `backend/src/email/` : un worker traite la file `EmailOutbox`, retente les échecs avec délai progressif et conserve les messages si SMTP n’est pas configuré. `SMTP_HOST` et `MAIL_FROM` sont requis pour la livraison; `SMTP_PORT` vaut 587 par défaut, `SMTP_SECURE` vaut false par défaut, et `SMTP_USER`/`SMTP_PASSWORD` sont facultatifs mais doivent être fournis ensemble. Les liens de récupération utilisent `FRONTEND_URL`.
- Rapports implémentés dans `backend/src/reports/` : filtres actifs et agrégats du parc, des incidents, des maintenances et des affectations selon période, département, emplacement et catégorie.
- Administration des utilisateurs implémentée dans `backend/src/users/` : `GET /api/users` liste les comptes avec pagination, recherche et filtre par rôle; `GET /api/users/roles` fournit les rôles; `POST /api/users` crée un compte; `PATCH /api/users/:id` change rôle et/ou statut. Les opérations sensibles sont journalisées et le dernier ADMIN actif est protégé.
- Références implémentées dans `backend/src/references/` : `GET /api/references` liste les références actives et inactives; des routes POST créent catégories, départements, emplacements et employés; des routes PATCH modifient les champs et activent/désactivent les enregistrements sans suppression physique. Les codes/matricules sont normalisés et uniques; les références liées sont vérifiées.
- Paramètres implémentés dans `backend/src/settings/` : `GET /api/settings` lit l’unique ligne `app_settings`; `PATCH /api/settings` permet à ADMIN de mettre à jour les champs autorisés.
- L’API des affectations exige désormais un rôle autorisé aussi pour les routes de lecture, de filtres et de résumé; les techniciens ne peuvent pas contourner le menu en appelant directement ces endpoints.
- `RolesGuard` laisse passer ADMIN sur toute route protégée par `@Roles`; les autorisations des autres rôles restent inchangées. Les contrôles métier complémentaires (par exemple, transitions et protection du dernier administrateur) restent appliqués.
- La route `GET /` est toujours le contrôleur d’exemple Nest et renvoie `Hello World!`.
- NestJS Observe est configuré. La liaison locale a été effectuée par l’utilisateur avec `npx @nestjs/observe link`; les secrets restent dans `backend/.env`.

### Fonctions encore planifiées

Les parcours métier complets des transitions d’incident et de maintenance restent à valider. La livraison d’e-mails nécessite une configuration SMTP valide dans l’environnement backend.

## 3. Modèle de données

Le schéma Prisma courant (`backend/prisma/schema.prisma`) contient les modèles :

- `Role`, `User` : rôles et comptes, utilisateurs désactivables et révocation des JWT via `tokenVersion`.
- `Department`, `Employee`, `Category`, `Location` : références organisationnelles et catégories; les localisations peuvent être hiérarchiques.
- `Equipment` : identité, catégorie, informations d’acquisition, état opérationnel et statut administratif.
- `Assignment` : affectation à un employé, département ou emplacement, avec émetteur, dates et statut.
- `Incident` : référence, équipement, déclarant, technicien, priorité et état.
- `MaintenanceRecord` : intervention, référence, planification, états, dates réelles, diagnostic, actions, pièces, coûts et résultat.
- `Notification` : notifications persistées par utilisateur, dédupliquées par événement et marquables comme lues.
- `PasswordResetToken` : empreinte unique d’un jeton de récupération, associée à un compte et à une date d’expiration.
- `EmailOutbox` : e-mails persistés avant envoi, avec déduplication, état de traitement, compteur de tentatives et date de prochain essai.
- `AuditLog` : journal d’audit générique.
- `AppSetting` : paramètres globaux de la plateforme, singleton `app_settings` avec identifiant fixe `1`.

Les identifiants sont des UUID. PostgreSQL est configuré dans Prisma; l’URL est fournie par `DATABASE_URL`. Les migrations ajoutent l’authentification (`20261126125754_add_auth_token_version`), les contraintes des affectations (`20261127075822_add_assignment_constraints`) et le cycle de maintenance (`20261127094500_add_maintenance_workflow`) après la migration initiale.
La migration Maintenance renseigne une référence pour les anciennes interventions et déduit leur état initial de `ended_at`; elle rend `started_at` nullable pour permettre la planification. Elle est appliquée à la base PostgreSQL locale; les autres environnements doivent l’appliquer avant d’utiliser l’API Maintenance. La migration `20261127104500_platform_admin_features` crée `app_settings` et insère ses valeurs initiales; elle a été appliquée à la base PostgreSQL locale. Les autres environnements doivent l’appliquer avant d’utiliser les paramètres.

La migration `20261130123000_automation_notifications_reports` ajoute le stockage des notifications et l’état opérationnel précédent d’une intervention. Elle est appliquée à la base PostgreSQL locale; les autres environnements doivent l’appliquer avant d’utiliser le tableau de bord, les notifications et l’annulation d’une maintenance en cours.

La migration `20261201140000_password_reset_email_outbox` crée les tables `password_reset_tokens` et `email_outbox`. Elle doit être appliquée dans chaque environnement avant d’utiliser la récupération du mot de passe ou l’envoi des e-mails; elle n’a pas été appliquée à la base locale lors de la dernière vérification.

La règle du bénéficiaire d’une affectation et l’unicité partielle d’une affectation active sont créées par `20261127075822_add_assignment_constraints`; ces contraintes SQL ne sont pas toutes représentables dans `schema.prisma`. Garder le schéma de référence et les migrations alignés.

## 4. Rôles et amorçage des données

Les rôles prévus et créés par le seed sont `ADMIN`, `RESPONSABLE`, `SUPERVISEUR`, `AGENT` et `TECHNICIEN`. Le rôle `ADMIN` contourne les restrictions de rôle déclarées sur les routes authentifiées et peut accéder aux opérations d’administration; les autres rôles conservent leurs permissions par domaine. Le seed (`backend/prisma/seed.ts`) crée/met à jour les rôles et peut créer le premier administrateur uniquement si `BOOTSTRAP_ADMIN_EMAIL` et `BOOTSTRAP_ADMIN_PASSWORD` sont tous deux renseignés. Le mot de passe bootstrap doit faire au moins 12 caractères. Le seed ne crée pas de comptes d'employés ni de données d'inventaire.

Les permissions métier des domaines implémentés sont appliquées par l’API. ADMIN dispose de l’accès global; les autres rôles restent soumis à leurs permissions par domaine.

| Domaine / pages | Accès et actions |
|---|---|
| Tableau de bord et rapports | `ADMIN`, `RESPONSABLE`, `SUPERVISEUR` |
| Notifications | Tous les rôles authentifiés |
| Inventaire : consultation | Tous les rôles authentifiés |
| Équipements : création, modification, archivage, désarchivage | `ADMIN` |
| Affectations : consultation, création, restitution | `ADMIN`, `RESPONSABLE`, `SUPERVISEUR`, `AGENT` |
| Incidents : consultation et déclaration | Tous les rôles authentifiés |
| Incidents : évolution de statut | `ADMIN` ou technicien attribué |
| Incidents : attribution d’un technicien | `ADMIN` |
| Maintenance : consultation et création | `ADMIN`, `TECHNICIEN` |
| Maintenance : modification | `ADMIN` pour tout; technicien responsable uniquement |
| Maintenance : attribution/réattribution d’un technicien | `ADMIN` |
| Utilisateurs, références et paramètres | `ADMIN` |
| Aide et profil | Tous les rôles authentifiés |

## 5. Configuration locale et commandes

Ne jamais copier de secrets dans ce document, dans les prompts ou dans le dépôt. Créer les fichiers locaux depuis les `.env.example`, puis fournir des valeurs propres à l’environnement :

- `backend/.env` : `DATABASE_URL`, `PORT`, `FRONTEND_URL`, `JWT_SECRET`, `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD`; Observe peut utiliser `OBSERVE_APP_KEY` et `OBSERVE_APP_SECRET`.
- `frontend/.env.local` : `NEXT_PUBLIC_API_URL`.
- Générer un nouveau `JWT_SECRET` aléatoire d’au moins 32 octets; ne pas réutiliser une valeur d’exemple.

Commandes décrites par le dépôt, à exécuter dans le dossier du module concerné :

```powershell
# Backend
cd backend
npm install
npx prisma generate
npx prisma migrate dev
npm run db:seed
npm run start:dev

# Frontend, dans un autre terminal
cd frontend
npm install
npm run dev
```

Pour peupler la base avec un jeu de démonstration d'affectations, incidents et maintenances, exécuter `database/donnees_demo_affectations_incidents_maintenance.sql` après les migrations et `npm run db:seed`. Ce script PostgreSQL requiert un utilisateur `ADMIN` actif et un utilisateur `TECHNICIEN` actif; il crée également les références, un employé et trois équipements de démonstration.

Le backend propose aussi `npm run build`, `npm run lint`, `npm test` et `npm run test:e2e`. Les tests e2e utilisent PostgreSQL réel et requièrent une base configurée avec migrations et rôles du seed; ils couvrent l’authentification et un parcours équipement → affectation → incident → maintenance. Le frontend propose `npm run build` et `npm run lint`; aucun script de test frontend n’est actuellement défini.

Validations exécutées pour l’API d’inventaire et le module d’authentification : build et lint backend, 15 tests unitaires backend, build et lint frontend. Les tests e2e PostgreSQL couvrent désormais les parcours d’authentification et du cycle métier décrit ci-dessus.

Pour l’évolution de désarchivage : build et lint backend, 10 tests ciblés du service et du contrôleur d’équipements, build et lint frontend. Le test avec PostgreSQL réel reste à effectuer.

Pour le module Affectations : build et lint backend, 25 tests unitaires backend, build et lint frontend, puis application locale de la migration `20261127075822_add_assignment_constraints` sur PostgreSQL. Aucun test e2e du module n’a encore été exécuté.

Validation des fonctions d’administration et des rôles : build et lint backend/frontend; 50 tests unitaires backend passent, incluant la politique ADMIN, les rôles des routes affectations/paramètres, ainsi que le DTO des paramètres. La migration `20261127104500_platform_admin_features` a été appliquée à PostgreSQL local avec `prisma migrate deploy`; aucun test e2e n’a été exécuté. La page ouverte sans session a été vérifiée : son contenu protégé est masqué et l’invitation à se connecter s’affiche. Les menus par rôle n’ont pas été validés avec un compte réel de chaque rôle.

Pour la correction du script de démonstration et la gestion complète des références : suppression du caractère parasite en tête du SQL; endpoints PATCH et actions activer/désactiver ajoutés à l’API et à l’interface; parcours e2e PostgreSQL exécuté. Build backend, 50 tests unitaires, 6 tests e2e, lint et build frontend passent. L’évolution ultérieure ajoute l’API des rapports et notifications, le suivi des maintenances échues et notifications non lues au tableau de bord, ainsi que la synchronisation automatique des statuts d’équipement lors des changements d’état d’incident et de maintenance. Les pages Rapports et Notifications ont ensuite été ajoutées à l’interface.

Pour le résumé du tableau de bord et la collection Postman : test unitaire ciblé du service dashboard, build et lint backend, build et lint frontend réussis; le JSON Postman et ses neuf scripts de réponse ont été vérifiés syntaxiquement. Aucun test e2e avec PostgreSQL n’a été exécuté pour cette évolution.

Pour l’interface de pilotage : 51 tests unitaires backend, lint backend, lint frontend et vérification TypeScript frontend passent. Les jeux d’essai incidents et maintenance incluent l’équipement lu lors de la publication des notifications. Les pages Rapports et Notifications, la cloche du bandeau et l’export CSV sont disponibles. Aucun parcours navigateur authentifié n’a été rejoué pour cette évolution.

Pour l’export PDF, la récupération du mot de passe et les e-mails : build/lint backend, 60 tests unitaires backend et validation Prisma réussissent; le build frontend et le lint ESLint ciblé sur les fichiers modifiés réussissent. Le lint ESLint global du frontend signale encore l’appel synchrone à `setState` dans `src/components/modal-dialog.tsx`, hors des fichiers de cette évolution. La migration SMTP/récupération n’a pas été appliquée; aucun test e2e PostgreSQL, parcours navigateur authentifié ou envoi via un serveur SMTP réel n’a été exécuté.

## 6. Sources de vérité et fichiers utiles

- Application frontend : `frontend/src/app/page.tsx`, `frontend/src/app/layout.tsx`, `frontend/src/app/globals.css`.
- Bootstrap et configuration API : `backend/src/main.ts`, `backend/src/app.module.ts`.
- Authentification : `backend/src/auth/`.
- Schéma et migrations : `backend/prisma/schema.prisma`, `backend/prisma/migrations/`, `backend/prisma/seed.ts`.
- Contrat API et statut des routes : `docs/api-contract.md`.
- Modélisation : `docs/uml/`; schéma SQL de référence : `database/schema.sql`.
- Exemple d’import d’inventaire et modèle d’import d’affectations : `database/equipements_exemple.sql`; les affectations se résolvent par code employé/département/emplacement et email utilisateur existants.
- Import combiné des affectations, incidents et maintenances : `database/import_affectations_incidents_maintenance.sql`; renseigner les lignes de staging avec les références réelles avant exécution. Le script a été validé sur PostgreSQL local sans lignes de données.
- Jeu de démonstration : `database/donnees_demo_affectations_incidents_maintenance.sql`; crée des références, équipements et exemples reliés d’affectation, d’incidents et d’interventions. Requiert un compte actif `ADMIN` et `TECHNICIEN`.
- Collection de requêtes manuelles : `postman/peex-inventory.postman_collection.json`.

## 7. Consigne pour les prochaines modifications

Après tout changement qui affecte le comportement, l’architecture, les contrats API, le schéma, la configuration, les commandes ou l’état d’avancement du produit, mettre à jour ce document **dans la même modification**. Préciser ce qui est maintenant implémenté, ce qui reste planifié, les nouvelles variables ou commandes et les validations effectivement exécutées. Ne pas inscrire de secrets. Si une modification est purement interne et ne change aucun de ces éléments, une mise à jour du récapitulatif n’est pas nécessaire.

## 8. Prompt de reprise prêt à copier

```text
Tu interviens sur PEEX Inventory. Lis d’abord docs/project-context.md et les fichiers sources qu’il référence avant de modifier le code. Ce document décrit l’état constaté du dépôt, distingue l’implémenté du planifié et doit être mis à jour dans la même modification si le comportement, l’architecture, l’API, le schéma, la configuration, les commandes ou l’avancement du produit changent. Ne divulgue jamais de valeurs provenant des fichiers .env. Respecte les conventions et instructions AGENTS.md du module concerné. Ma demande :
[décrire ici la modification souhaitée]
```
