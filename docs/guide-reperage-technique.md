# Guide de repérage technique — PEEX Inventory

Ce guide sert à retrouver dans le code les notions de programmation orientée
objet, les échanges frontend/backend et les concepts de base de données. Les
emplacements indiqués sont ceux du dépôt. Une notion est signalée comme
absente lorsqu'on ne trouve pas d'exemple correspondant plutôt que de lui
attribuer artificiellement un morceau de code.

## 1. Vue rapide : où commencer

| Question | Fichier ou dossier de départ |
|---|---|
| Où démarre le frontend ? | `frontend/src/app/layout.tsx`, `frontend/src/app/page.tsx` |
| Où sont les pages ? | `frontend/src/app/` |
| Où est le client HTTP frontend ? | `frontend/src/lib/api.ts` |
| Où sont les composants partagés ? | `frontend/src/components/` |
| Où démarre l'API ? | `backend/src/main.ts` |
| Où les modules backend sont-ils assemblés ? | `backend/src/app.module.ts` |
| Où trouver les routes ? | `backend/src/<domaine>/*.controller.ts` |
| Où se trouvent les règles métier ? | `backend/src/<domaine>/*.service.ts` |
| Où trouver les modèles et relations SQL ? | `backend/prisma/schema.prisma` |
| Où retrouver les contraintes SQL et leur historique ? | `backend/prisma/migrations/*/migration.sql` |

## 2. Notions objet et programmation orientée objet

### Définitions et exemples vérifiables

| Notion | Repérage dans ce projet |
|---|---|
| **Classe** | Côté backend, les contrôleurs, services, modules, guards et DTO sont déclarés avec `class` et les décorateurs NestJS : par exemple `EquipmentsController`, `EquipmentsService`, `AuthController` et `CreateEquipmentDto`. Côté frontend, les écrans React sont principalement des fonctions, pas des classes. |
| **Objet** | Les objets sont les instances de classes (par ex. un service injecté par NestJS et un DTO construit pour valider une requête) ainsi que les objets littéraux utilisés comme données/options. Exemples : `EQUIPMENT_DETAIL_SELECT` dans `backend/src/equipments/equipments.service.ts`, `navigation` dans `frontend/src/components/workspace-shell.tsx`, les paramètres `RequestInit` du client et les enregistrements JSON retournés par Prisma. |
| **Constructeur** | Les `constructor(...)` des services et contrôleurs reçoivent leurs dépendances par injection NestJS, par ex. `EquipmentsService(PrismaService)` et `EquipmentsController(EquipmentsService)`. Le client frontend expose aussi un constructeur explicite dans `ApiError`, pour initialiser son message et son statut HTTP. |
| **Encapsulation** | Les règles et opérations sont regroupées dans les services de domaine. Les contrôleurs exposent les routes et délèguent; par exemple `EquipmentsController` appelle `EquipmentsService`, qui vérifie les références, les statuts, les transactions et les erreurs de persistance. Dans le frontend, `requestApi` encapsule URL de base, jeton, renouvellement, JSON et erreurs. |
| **Abstraction** | `requestApi` masque les détails HTTP aux pages. Côté backend, les contrôleurs délèguent aux services; `PrismaService` fournit une interface applicative commune à la connexion Prisma/PostgreSQL. Les DTO décrivent les formes et règles d'entrée sans mélanger ces validations aux composants visuels. |
| **Composition** | NestJS assemble les modules et leurs contrôleurs/services dans `backend/src/app.module.ts`. Les écrans assemblent des composants React : `frontend/src/app/page.tsx` compose `WorkspaceShell` et `DashboardContent`; `WorkspaceShell` compose notamment `GuestAccess`, `NotificationCenter` et `WorkspaceUserIdentity`. Les modèles Prisma composent aussi leurs relations, par exemple un équipement possède plusieurs caractéristiques et incidents. |
| **Héritage** | Il existe, mais il n'est pas le principe général du modèle métier : `PrismaService extends PrismaClient`; `CreateEquipmentDto` et `UpdateEquipmentDto` étendent `EquipmentOptionalFieldsDto`; `UpdateDepartmentDto` et `UpdateLocationDto` étendent `UpdateCategoryDto`; enfin `ApiError extends Error` dans `frontend/src/lib/api.ts`. |
| **Polymorphisme** | Pas de hiérarchie polymorphique d'entités métier ni de famille de composants React basée sur l'héritage repérée. L'usage concret le plus proche est l'implémentation de contrats d'interface par `PrismaService` et `EmailOutboxService` (`OnModuleInit`/`OnModuleDestroy`), que NestJS peut appeler selon le cycle de vie. Les types discriminés (par ex. `beneficiaryType`) sont des choix de données, pas de l'héritage objet. |

### Lecture par blocs frontend

| Bloc | Fichiers représentatifs | Ce qu'on y repère |
|---|---|---|
| Pages et navigation | `frontend/src/app/**/page.tsx`, `frontend/src/app/layout.tsx`, `frontend/src/app/page.tsx` | Routage Next.js par dossiers; pages-composants fonctionnelles; composition des écrans. |
| Enveloppe commune | `frontend/src/components/workspace-shell.tsx`, `frontend/src/lib/permissions.ts` | Composition (`children`), props typées, état local via hooks et filtrage du menu par rôle. |
| Client API et session | `frontend/src/lib/api.ts` | Abstraction HTTP, classe `ApiError`, objets de requête, stockage de session et renouvellement. |
| Inventaire | `frontend/src/app/inventory/inventory-content.tsx` et `equipment-*-dialog.tsx` | État et interactions React, appels API, composition des fenêtres de détail, formulaire et caractéristiques. |
| Affectations / incidents / maintenance | `frontend/src/app/assignments/assignments-content.tsx`, `incidents/incidents-content.tsx`, `maintenance/maintenance-content.tsx` | Écrans fonctionnels composés de formulaires, tableaux et dialogues; pas de classes de domaine frontend. |
| Administration | `frontend/src/app/team/team-content.tsx`, `references/references-content.tsx`, `settings/settings-content.tsx` | Formulaires, types TypeScript, objets d'état et appels API. |
| Rapports / notifications / corbeille | `frontend/src/app/reports/reports-content.tsx`, `notifications/notifications-content.tsx`, `trash/trash-content.tsx`, `frontend/src/components/notification-center.tsx`, `trash-actions.tsx` | Composition de composants et appels vers les routes de lecture, marquage, restauration ou suppression. |
| Authentification et aide | `frontend/src/app/login/page.tsx`, `forgot-password/page.tsx`, `reset-password/page.tsx`, `profile/profile-content.tsx`, `help/help-content.tsx` | Écrans de formulaires et appels d'authentification; logique d'interface en fonctions/hooks. |

### Lecture par blocs backend

La structure est répétée dans les domaines : **Controller** = entrée HTTP et
contrôle de forme/accès; **Service** = règles métier et Prisma; **DTO** =
validation/transformation des données; **Module** = câblage NestJS. Un
constructeur injecte habituellement le service ou `PrismaService`.

| Bloc backend | Dossier | Responsabilité / notions à observer |
|---|---|---|
| Assemblage et démarrage | `backend/src/main.ts`, `app.module.ts`, `app.controller.ts`, `app.service.ts` | Bootstrap, validation globale, CORS, modules et composition par injection. `GET /` du contrôleur d'exemple répond `Hello World!`. |
| Authentification et autorisation | `backend/src/auth/` | Contrôleur/service, guards, décorateur de rôle et identité courante; encapsule login, refresh, réinitialisation et contrôle d'accès. |
| Inventaire | `backend/src/equipments/` | Contrôleur, service, DTO et service de synchronisation d'état; règles de création, archivage, caractéristiques et codes séquentiels. |
| Affectations | `backend/src/assignments/` | Valide bénéficiaire/équipement et unicité d'une affectation active; expose lecture, création et restitution. |
| Incidents | `backend/src/incidents/` | Valide transitions, droits du technicien, audit et synchronisation de l'état d'équipement. |
| Maintenance | `backend/src/maintenance/` | Cycle des interventions, attribution, filtres et transactions métier. |
| Références | `backend/src/references/` | CRUD/activation des catégories, départements, emplacements et employés/stagiaires; DTO de création et de mise à jour. |
| Comptes et paramètres | `backend/src/users/`, `backend/src/settings/` | Administration des comptes/rôles et lecture/écriture des paramètres. |
| Tableau de bord et rapports | `backend/src/dashboard/`, `backend/src/reports/` | Agrégations et composition de données venant de plusieurs modèles. |
| Notifications et courriels | `backend/src/notifications/`, `backend/src/email/` | Notifications et file d'envoi; `EmailOutboxService` implémente aussi les hooks du cycle de vie Nest. |
| Corbeille | `backend/src/trash/` | Suppression logique, restauration et purge selon le type et les permissions. |
| Accès base de données | `backend/src/prisma/` | `PrismaService` hérite de `PrismaClient` et ouvre/ferme la connexion dans les hooks Nest. |

## 3. URL et liaison frontend ↔ backend

En développement, l'URL de base frontend est `NEXT_PUBLIC_API_URL`; le
fallback du code est `http://localhost:3001`. Le frontend construit les URL en
concaténant cette base avec les chemins `/api/...` dans
`frontend/src/lib/api.ts` via `requestApi`. Le backend écoute sur `PORT`
(3001 par défaut), autorise le frontend configuré par `FRONTEND_URL`
(http://localhost:3000 par défaut) et active CORS avec les credentials dans
`backend/src/main.ts`. La configuration documentée se trouve dans
`frontend/.env.example` et `backend/.env.example`.

Le parcours standard est :

`page/composant React` → `requestApi(path)` → `fetch(API_BASE_URL + path)` →
`Controller NestJS` → `Service` → `PrismaService` → PostgreSQL → réponse JSON.

| Bloc/page frontend | Appels API employés | Contrôleur backend |
|---|---|---|
| Connexion, session et récupération | `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` | `backend/src/auth/auth.controller.ts`; le renouvellement est appelé directement par `frontend/src/lib/api.ts`. |
| Identité courante | `GET /api/auth/me` est déclaré dans l'API; aucun appel correspondant n'a été trouvé dans les écrans frontend actuels. | `backend/src/auth/auth.controller.ts` |
| Inventaire | `GET /api/equipments`, `/filters`, `/summary`, `GET /:id`, `POST /`, `PATCH /:id`, `PUT /:id/characteristics`, `POST /:id/archive`, `POST /:id/unarchive` | `backend/src/equipments/equipments.controller.ts` |
| Affectations | `GET /api/assignments`, `/filters`, `/summary`, `POST /`, `POST /:id/return` | `backend/src/assignments/assignments.controller.ts` |
| Incidents | `GET /api/incidents`, `/filters`, `/summary`, `GET /:id`, `POST /`, `PATCH /:id/status`, `PATCH /:id/technician` | `backend/src/incidents/incidents.controller.ts` |
| Maintenance | `GET /api/maintenance`, `/filters`, `/summary`, `GET /:id`, `POST /`, `PATCH /:id`, `PATCH /:id/technician` | `backend/src/maintenance/maintenance.controller.ts` |
| Tableau de bord | `GET /api/dashboard/summary` | `backend/src/dashboard/dashboard.controller.ts` |
| Rapports | `GET /api/reports/filters`, `GET /api/reports` (avec filtres de query) | `backend/src/reports/reports.controller.ts` |
| Notifications | `GET /api/notifications`, `PATCH /api/notifications/read-all`, `PATCH /api/notifications/:id/read` | `backend/src/notifications/notifications.controller.ts` |
| Utilisateurs | `GET /api/users`, `GET /api/users/roles`, `POST /api/users`, `PATCH /api/users/:id` | `backend/src/users/users.controller.ts` |
| Références | `GET /api/references`; `POST` et `PATCH` sur `categories`, `departments`, `locations`, `employees`; `PATCH /:type/:id/active` | `backend/src/references/references.controller.ts` |
| Paramètres | `GET /api/settings`, `PATCH /api/settings` | `backend/src/settings/settings.controller.ts` |
| Corbeille | `GET /api/trash`, `DELETE /api/trash/:type/:id`, `PATCH /api/trash/:type/:id/restore`, `DELETE /api/trash/:type/:id/permanent` | `backend/src/trash/trash.controller.ts` |

Les contrôleurs déclarent le préfixe et les méthodes HTTP avec `@Controller`,
`@Get`, `@Post`, `@Patch`, `@Put` et `@Delete`. Les noms de chemins `:id` et
`:type` sont des paramètres. Les détails de corps, filtres, rôles et réponses
figurent dans [`api-contract.md`](./api-contract.md). Le chemin
`POST /api/auth/google` apparaît seulement dans un bloc commenté : il n'est pas
un endpoint actif. `GET /` est la route d'exemple sans préfixe `/api`.

## 4. Relations, jointures et sous-requêtes

### Jointures relationnelles

Les relations sont définies par `@relation` dans
[`backend/prisma/schema.prisma`](../backend/prisma/schema.prisma). Le code
demande les données liées via `select` ou `include`; Prisma construit les
requêtes SQL nécessaires. Ces appels sont des **jointures relationnelles au
niveau de l'ORM**, mais le dépôt n'écrit pas de `JOIN` SQL à la main pour ces
lectures; ne pas supposer la forme exacte du SQL généré.

Exemples pour s'entraîner :

- Affectation → équipement, employé, département, emplacement et compte auteur :
  `ASSIGNMENT_SELECT` dans `backend/src/assignments/assignments.service.ts`.
- Équipement → catégorie, département, emplacement et caractéristiques :
  `EQUIPMENT_DETAIL_SELECT` dans `backend/src/equipments/equipments.service.ts`.
- Incident → équipement, déclarant et technicien :
  sélection dans `backend/src/incidents/incidents.service.ts`.
- Intervention → équipement, incident et technicien :
  sélection dans `backend/src/maintenance/maintenance.service.ts`.
- Références → parent d'un emplacement et département d'un employé :
  `include` dans `backend/src/references/references.service.ts`.

### Sous-requêtes et filtres d'existence

Aucune sous-requête SQL `SELECT (...)`/`EXISTS (...)` écrite manuellement n'a
été repérée dans les sources examinées. En revanche, Prisma exprime des tests
relationnels qui peuvent être compilés en sous-requêtes SQL ou en jointures
selon son moteur et sa stratégie :

- `assignments: { some: ACTIVE_ASSIGNMENT_FILTER }` et
  `assignments: { none: ACTIVE_ASSIGNMENT_FILTER }` dans
  `backend/src/equipments/equipments.service.ts`;
- vérification de l'existence d'affectations actives dans
  `backend/src/assignments/assignments.service.ts`;
- filtres imbriqués sur `equipment`, `reportedBy` ou `technician` dans les
  services incidents et maintenance.

La seule requête SQL brute repérée dans ce flux est
`SELECT nextval('equipment_inventory_code_seq')` dans
`backend/src/equipments/equipments.service.ts`; elle lit une séquence et n'est
pas une sous-requête.

## 5. Modèle de données : normalisation, contraintes et index

### Normalisation

Le schéma est relationnel et sépare les entités référentielles : rôles,
utilisateurs, employés, départements, catégories, emplacements et équipements
sont des modèles distincts reliés par identifiants. Cela évite de répéter leurs
libellés dans chaque enregistrement métier et s'apparente à une modélisation
normalisée. Ce guide n'est pas une preuve formelle de conformité à une forme
normale.

Cas particuliers importants :

- Les employés et stagiaires partagent `Employee`; `type` vaut `EMPLOYEE` ou
  `STAGIAIRE`. Il n'existe donc pas deux tables/classes séparées pour eux.
- Les caractéristiques libres des équipements sont des lignes dans
  `EquipmentCharacteristic`, non des colonnes ajoutées à chaque équipement.
- `Assignment` utilise `beneficiaryType` et trois clés étrangères facultatives
  (`employeeId`, `departmentId`, `locationId`) avec une contrainte `CHECK` qui
  impose exactement un bénéficiaire cohérent.
- `AuditLog.entityId` est un identifiant générique sans clé étrangère vers
  chacune des tables métier.
- `Equipment.operatingStatus` est une valeur enregistrée et synchronisée avec
  l'état des incidents/maintenances; elle est donc en partie dérivée du cycle
  métier, et non une relation normalisée supplémentaire.

### Contraintes

Repérer d'abord les annotations de
[`schema.prisma`](../backend/prisma/schema.prisma), puis vérifier les migrations
car les contraintes SQL particulières ne sont pas toutes représentées dans le
schéma Prisma.

| Type | Exemples du projet |
|---|---|
| **Clé primaire** | `id @id` (UUID) sur les modèles; `AppSetting.id` est un entier singleton. |
| **UNIQUE** | `User.email`, `Role.name`, codes de catégorie/département/emplacement/équipement, `Employee.matricule`, références d'incident/maintenance, clés de déduplication. Caractéristique : unique sur `(equipmentId, name)`. |
| **NOT NULL** | Un champ Prisma sans `?` est requis et devient généralement `NOT NULL` en SQL. Exemples : noms, codes, état, `equipmentId`; les champs optionnels `?` peuvent être NULL. |
| **Clé étrangère** | `User.roleId → Role.id`; `Equipment.categoryId → Category.id`; `Assignment.equipmentId → Equipment.id`; `Incident.equipmentId → Equipment.id`; `MaintenanceRecord.equipmentId → Equipment.id`. Rechercher `@relation(fields: ..., references: ...)`. |
| **CHECK** | `ck_assignment_beneficiary` impose le bénéficiaire de l'affectation correspondant à son type; `app_settings_singleton_check` impose `id = 1`. |
| **Unicité conditionnelle** | `uq_assignments_one_active_per_equipment` est un index unique partiel PostgreSQL limité aux affectations `ACTIVE` non restituées. La migration protège la concurrence au niveau base, en complément de la vérification du service. |
| **Actions de suppression** | La plupart des FK métier sont `NO ACTION`; certaines relations dépendantes (caractéristiques, notifications, jetons de reset et file e-mail) utilisent `CASCADE`. Lire précisément `onDelete` dans le schéma/la migration avant de conclure. |

La contrainte bénéficiaire et l'index partiel sont explicitement définis dans
`backend/prisma/migrations/20261127075822_add_assignment_constraints/migration.sql`.

### Index utiles à identifier

Les `@@index` et `@@unique` se trouvent dans `backend/prisma/schema.prisma`;
leur définition SQL matérialisée se retrouve sous `CREATE INDEX` et
`CREATE UNIQUE INDEX` dans les migrations.

- Unicité et recherche d'identifiants : index uniques sur e-mail, codes,
  matricule et références; clés primaires sur les IDs.
- Inventaire : `idx_equipments_category`,
  `idx_equipments_location`, `idx_equipments_operating_status` et les index
  `deleted_at`.
- Recherche/suivi métier : index équipement/statut des affectations et
  incidents; index composites maintenance `(status, planned_at)` et
  `(technician_id, status)`.
- Opérations : `idx_audit_logs_entity(entity, entity_id)`,
  `idx_notifications_user_read_created(user_id, read_at, created_at)` et
  index EmailOutbox sur `(status, next_attempt_at)` et `(status, locked_at)`.
- Corbeille : la migration `20261203093000_add_trash` ajoute un index
  `deleted_at` à chacun des modèles concernés.

Un index accélère certains accès, mais chaque index a un coût de stockage et
d'écriture. Sa présence seule ne garantit pas qu'une requête l'utilise.

## 6. Migrations Prisma

Les fichiers horodatés dans `backend/prisma/migrations/` sont l'historique
versionné du schéma; chacun contient un `migration.sql`. Les noms ci-dessous
permettent de les repérer dans l'ordre :

| Migration | Repère fonctionnel |
|---|---|
| `20261126124113_init` | Création initiale des rôles, utilisateurs et tables métier, clés étrangères et index de départ. |
| `20261126125754_add_auth_token_version` | Version de jeton sur les utilisateurs pour révoquer les sessions. |
| `20261127075822_add_assignment_constraints` | Type/bénéficiaire cohérent et unicité partielle d'une affectation active par équipement. |
| `20261127094500_add_maintenance_workflow` | Références et statuts de maintenance, planification et index associés. |
| `20261127104500_platform_admin_features` | Paramètres globaux singleton avec contrainte `id = 1`. |
| `20261130123000_automation_notifications_reports` | Notifications persistées, déduplication et index de lecture; données de suivi requises par l'automatisation. |
| `20261201140000_password_reset_email_outbox` | Jetons de réinitialisation et file d'e-mails, contraintes et index de traitement. |
| `20261203093000_add_trash` | Colonnes `deleted_at` et index de suppression logique. |
| `20261203113800_add_employee_type` | Discriminateur `EMPLOYEE`/`STAGIAIRE`. |
| `20261203120600_add_branded_onboarding_emails` | Autorise une file e-mail sans compte lié et ajoute le contenu HTML. |
| `20261203123500_add_equipment_inventory_code_sequence` | Séquence PostgreSQL des codes inventaire. |
| `20261203132000_add_equipment_characteristics_and_owner` | Caractéristiques d'équipement, unicité par nom/équipement et champ `owner`. |

La présence d'un fichier de migration signifie qu'il est versionné dans le
dépôt, pas qu'il a été appliqué à chaque base. L'état local ou distant se
vérifie avec Prisma et les informations de déploiement; ne pas déduire son
application d'après le seul code source.

## 7. Parcours conseillés pour l'étude

1. Suivre une liste d'équipements : composant inventaire →
   `requestApi` → contrôleur équipements → service → `select` Prisma et relations.
2. Suivre une création : DTO et validation globale → contrôleur → règles du
   service → contraintes/index en base.
3. Lire une affectation en joignant mentalement équipement et bénéficiaire;
   comparer le filtre applicatif avec `CHECK` et index partiel SQL.
4. Comparer un endpoint protégé avec les guards/décorateurs de rôle et les
   règles métier supplémentaires dans le service.
5. Pour chaque changement de schéma, suivre le modèle Prisma et la migration
   SQL correspondante plutôt que de lire un seul des deux.

Pour le contrat détaillé des endpoints, voir [`api-contract.md`](./api-contract.md);
pour les rôles et le fonctionnement produit, voir
[`fonctionnement-plateforme.md`](./fonctionnement-plateforme.md) et
[`project-context.md`](./project-context.md).
