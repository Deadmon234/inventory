# Contrat API PEEX Inventory

## Conventions

- Base URL locale : `http://localhost:3001`.
- Les routes de l'API sont préfixées par `/api`.
- Les corps et réponses sont en JSON, sauf réponse `204 No Content`.
- Les dates sont transmises au format ISO 8601 ; les identifiants sont des UUID.
- L'authentification utilise un JWT Bearer valable 15 minutes, renouvelé automatiquement par le navigateur pendant la session grâce à un cookie HttpOnly de session.
- Les erreurs suivent le format NestJS `{ "statusCode": 400, "message": "...", "error": "..." }`.
- ADMIN peut accéder à toute route authentifiée, y compris celles réservées à d'autres rôles. Les autres comptes restent soumis aux rôles et contrôles métier décrits ci-dessous.
- Les endpoints décrits comme implémentés sont disponibles après application des migrations requises. Les extensions explicitement signalées comme planifiées ne sont pas codées.

## Authentification — implémenté

### `POST /api/auth/login`

Requête :

```json
{
  "email": "admin@peex.example",
  "password": "mot-de-passe"
}
```

Réponse `200` :

```json
{
  "accessToken": "<jwt>",
  "tokenType": "Bearer",
  "expiresIn": 900,
  "user": {
    "id": "uuid",
    "email": "admin@peex.example",
    "role": "ADMIN"
  }
}
```

Identifiants incorrects ou compte désactivé : `401`. Les rôles et le premier administrateur sont initialisés par `npm run db:seed`; les autres comptes peuvent être créés par un administrateur via `/api/users`.
La réponse définit aussi le cookie HttpOnly de session `peex.refresh`; le jeton de renouvellement n'est pas exposé dans le JSON.

<!-- Connexion Google désactivée : POST /api/auth/google -->

### `POST /api/auth/refresh`

Le navigateur envoie automatiquement le cookie HttpOnly `peex.refresh`; aucun corps n'est requis. La réponse `200` contient un nouvel objet d'accès (`accessToken`, `tokenType`, `expiresIn`, `user`), avec un JWT Bearer valable 15 minutes. Le client renouvelle le jeton à la réception d'un `401` dû à son expiration. La session du cookie est limitée à la session du navigateur; une session révoquée ou un compte inactif renvoie `401` et le cookie est supprimé.

### `GET /api/auth/me`

En-tête : `Authorization: Bearer <accessToken>`.

Réponse `200` : l'objet `user` ci-dessus. Jeton absent, expiré, révoqué ou utilisateur désactivé : `401`.

### `POST /api/auth/logout`

En-tête : `Authorization: Bearer <accessToken>`.

Réponse `204`. Révoque tous les jetons déjà émis et les sessions de renouvellement de cet utilisateur, puis supprime le cookie HttpOnly. Le client doit aussi supprimer son jeton local.

### `POST /api/auth/forgot-password`

Route publique. Requête : `{ "email": "utilisateur@example.com" }`. Réponse `200` générique, que l’adresse corresponde ou non à un compte actif, afin de ne pas révéler l’existence d’un compte. Pour un compte actif, un lien unique est ajouté à la file d’e-mails; il expire après 30 minutes. Les demandes répétées sont limitées par compte.

### `POST /api/auth/reset-password`

Route publique. Requête : `{ "token": "<jeton reçu par e-mail>", "password": "<nouveau mot de passe>" }`. Le mot de passe doit comporter 12 à 128 caractères. Réponse `200` après consommation du jeton et révocation des sessions existantes; un jeton absent, expiré ou déjà utilisé renvoie `400`.

## Rôles

Les valeurs sont `ADMIN`, `RESPONSABLE`, `SUPERVISEUR`, `AGENT` et `TECHNICIEN`. Un endpoint protégé doit déclarer ses rôles autorisés ; l'identité et le rôle courants sont relus en base, afin qu'une désactivation ou un changement de rôle soit immédiatement pris en compte.

| Domaine | Accès |
|---|---|
| Tableau de bord et rapports | `ADMIN`, `RESPONSABLE`, `SUPERVISEUR` |
| Consultation de l'inventaire | Tous les rôles authentifiés |
| Création, modification, archivage et désarchivage d'équipements | `ADMIN` |
| Consultation et gestion des affectations | `ADMIN`, `RESPONSABLE`, `SUPERVISEUR`, `AGENT` |
| Déclaration et suivi d'incidents | `ADMIN`, `RESPONSABLE`, `SUPERVISEUR`, `AGENT`, `TECHNICIEN` |
| Traitement et clôture des incidents | `ADMIN` ou technicien attribué |
| Attribution d'un technicien à un incident | `ADMIN` |
| Interventions de maintenance | `ADMIN`, `TECHNICIEN` |
| Gestion des références et des utilisateurs | `ADMIN` |
| Notifications | Tous les rôles authentifiés |
| Assistant IA | Tous les rôles authentifiés |
| Corbeille : consulter, restaurer ou mettre en corbeille | Selon les droits du type métier |
| Suppression définitive depuis la corbeille | `ADMIN` |
| Paramètres de la plateforme | `ADMIN` |

Ces permissions sont appliquées par l’API. ADMIN est super-utilisateur et contourne les restrictions de rôle sur les routes authentifiées. Les règles métier restent valides, notamment les transitions d’état et l’interdiction de désactiver/rétrograder le dernier administrateur actif.

## Inventaire — consultation et gestion implémentées

### `GET /api/equipments`

- Accès : tous les rôles authentifiés.
- Paramètres optionnels : `page` (1 par défaut), `pageSize` (20 par défaut, maximum 100), `q`, `categoryId`, `operatingStatus`, `administrativeStatus`, `locationId`, `availability`.
- `q` recherche sans distinction de casse dans le code, le nom, la marque, le modèle et le numéro de série.
- `administrativeStatus` vaut `ACTIVE`, `RESERVED` ou `ARCHIVED`; par défaut seuls les équipements `ACTIVE` sont retournés.
- `operatingStatus` vaut `FUNCTIONAL`, `DEFECTIVE`, `MAINTENANCE` ou `OUT_OF_SERVICE`.
- `availability` vaut `AVAILABLE`, `ASSIGNED`, `MAINTENANCE` ou `OUT_OF_SERVICE`. Disponible signifie fonctionnel sans affectation active; affecté signifie avec affectation active.
- Réponse paginée : `{ "items": [], "page": 1, "pageSize": 20, "total": 0 }`. Chaque élément contient les informations principales, la catégorie, l’emplacement, les statuts, `hasActiveAssignment` et `hasCharacteristics` (vrai si au moins une caractéristique est enregistrée).
- L’endpoint exige un JWT Bearer. Il renvoie `401` si le jeton est manquant, invalide, expiré ou révoqué.

### `GET /api/equipments/filters`

- Accès : tous les rôles authentifiés.
- Renvoie les catégories, départements et emplacements actifs sous la forme `{ "categories": [], "departments": [], "locations": [] }`. Chaque référence contient `id` et `name`.

### `GET /api/equipments/summary`

- Accès : tous les rôles authentifiés.
- Renvoie les comptes réels des équipements actifs : `equipmentCount`, `availableCount`, `assignedCount`, `maintenanceCount` et `outOfServiceCount`.

### `GET /api/equipments/{id}`

- Accès : tous les rôles authentifiés.
- Renvoie la fiche détaillée, incluant le propriétaire, les informations d’acquisition, les statuts, les références catégorie/département/emplacement et la liste `characteristics` (`id`, `name`, `value`).
- Un identifiant invalide renvoie `400`; un équipement inexistant renvoie `404`.

### `POST /api/equipments`

- Accès : `ADMIN` uniquement.
- Champs obligatoires : `name`, `categoryId`.
- Champs optionnels : `brand`, `model`, `serialNumber`, `description`, `acquisitionDate`, `owner`, `acquisitionPrice`, `warrantyMonths`, `operatingStatus`, `departmentId`, `locationId`, `comment`.
- Le statut opérationnel par défaut est `FUNCTIONAL`. Le statut administratif est `ACTIVE` et ne peut pas être défini par le client.
- La plateforme attribue automatiquement un code unique au format `PEEX-00001` à la création; la séquence reprend après le plus grand code numérique existant. Le champ `code` ne doit pas être fourni par le client.
- Nécessite les migrations `20261203123500_add_equipment_inventory_code_sequence` et `20261203132000_add_equipment_characteristics_and_owner`.
- La catégorie, le département et l’emplacement fournis doivent être actifs.
- Renvoie la fiche créée (`201`). Code déjà utilisé : `409`; référence invalide ou inactive : `400`.

### `PATCH /api/equipments/{id}`

- Accès : `ADMIN` uniquement.
- Accepte partiellement les champs métier de `POST`, ainsi que `code` pour une modification. Les champs nullable peuvent recevoir `null` pour être effacés; `code`, `name` et `categoryId` ne peuvent pas être nuls.
- Un équipement archivé ne peut pas être modifié. Une requête vide est rejetée.
- Renvoie la fiche mise à jour (`200`). Équipement absent : `404`; code déjà utilisé ou statut incompatible : `409`.

### `PUT /api/equipments/{id}/characteristics`

- Accès : `ADMIN` uniquement.
- Remplace toutes les caractéristiques supplémentaires par la liste fournie dans `{ "characteristics": [{ "name": "Mémoire vive", "value": "16 Go" }] }`. La liste peut être vide pour tout effacer; maximum 30 paires, nom limité à 100 caractères et valeur à 1 000 caractères. Les noms doivent être uniques pour un même équipement.
- Un équipement archivé ne peut pas être modifié. La réponse contient la fiche détaillée mise à jour (`200`); équipement absent : `404`; noms dupliqués ou équipement archivé : `400`/`409`.

### `POST /api/equipments/{id}/archive`

- Accès : `ADMIN` uniquement.
- Archive l’équipement sans supprimer ses données ni son historique. L’archivage est refusé tant qu’une affectation est active.
- Renvoie la fiche archivée (`200`). Équipement absent : `404`; affectation active : `409`.

### `POST /api/equipments/{id}/unarchive`

- Accès : `ADMIN` uniquement.
- Rétablit le statut administratif `ACTIVE` sans modifier les informations ni l’historique de l’équipement.
- Renvoie la fiche rétablie (`200`). Équipement absent : `404`.

## Incidents — implémenté

Toutes les routes exigent un JWT Bearer. La lecture et la déclaration sont ouvertes à tous les rôles authentifiés. Les transitions de statut sont autorisées à `ADMIN` et au technicien attribué; l'attribution d'un technicien est réservée à `ADMIN`.

### `GET /api/incidents`

- Paramètres optionnels : `page` (1 par défaut), `pageSize` (20 par défaut, maximum 100), `status`, `priority`, `equipmentId`, `q`.
- `status` vaut `NEW`, `DIAGNOSIS`, `WAITING_PARTS`, `RESOLVED` ou `CLOSED`; `priority` vaut `LOW`, `MEDIUM`, `HIGH` ou `URGENT`.
- `q` recherche sans distinction de casse dans la référence, le type et la description, le code et le nom de l'équipement, ainsi que l'adresse du déclarant ou du technicien.
- Réponse paginée : `{ "items": [], "page": 1, "pageSize": 20, "total": 0 }`.

### `GET /api/incidents/filters` et `GET /api/incidents/summary`

- `/filters` renvoie les équipements non archivés et les comptes de techniciens actifs.
- `/summary` renvoie `openCount`, `urgentOpenCount`, `diagnosisCount` et `waitingPartsCount`. Un incident ouvert n'est ni `RESOLVED` ni `CLOSED`.

### `POST /api/incidents`

- Tous les rôles authentifiés.
- Champs requis : `equipmentId`, `problemType` (maximum 150 caractères), `description` (maximum 5000 caractères); `priority` est optionnel et vaut `MEDIUM` par défaut.
- Le serveur génère une référence `INC-{année}-{8 caractères}` et renseigne `reportedBy`; le statut initial est `NEW`.
- Un équipement archivé est refusé. L'opération et la déclaration sont journalisées dans `AuditLog`.

### `GET /api/incidents/{id}`

- Tous les rôles authentifiés.
- Renvoie les informations de l'incident, les interventions de maintenance liées et son historique d'audit.

### `PATCH /api/incidents/{id}/status`

- `ADMIN` ou `TECHNICIEN` attribué à l'incident. Un administrateur peut agir sur tout incident; un technicien ne peut agir que sur l'incident dont il est responsable.
- Corps : `{ "status": "DIAGNOSIS", "comment": "..." }`; `comment` est optionnel.
- Transitions autorisées : `NEW → DIAGNOSIS`; `DIAGNOSIS → WAITING_PARTS` ou `RESOLVED`; `WAITING_PARTS → DIAGNOSIS` ou `RESOLVED`; `RESOLVED → CLOSED`. `CLOSED` est terminal.
- Les transitions invalides sont refusées. La modification et son commentaire sont consignés dans `AuditLog`; le statut opérationnel de l'équipement est synchronisé avec les incidents et maintenances encore ouverts.

### `PATCH /api/incidents/{id}/technician`

- `ADMIN` uniquement.
- Corps : `{ "technicianId": "uuid" }`. Le compte ciblé doit être un technicien actif. L'attribution ou la réattribution est journalisée dans `AuditLog`.

## Autres domaines

### Tableau de bord — implémenté
- `GET /api/dashboard/summary` — `ADMIN`, `RESPONSABLE`, `SUPERVISEUR` (ADMIN peut aussi accéder via la règle super-utilisateur).
- Réponse : `equipmentCount`, `availableCount`, `assignedCount`, `maintenanceCount`, `defectiveCount`, `openIncidentCount`, `overdueMaintenanceCount`, `unreadNotificationCount`, `recentEquipments[]` et `recentActivities[]`. Les compteurs et les deux listes sont calculés depuis PostgreSQL; les maintenances en retard sont celles planifiées dont l'échéance est dépassée, et les notifications non lues sont propres à l'utilisateur courant. Avant le comptage, la route crée les rappels quotidiens de maintenance échue lorsque les paramètres de notification le permettent.

### Utilisateurs — implémenté

Toutes les routes exigent un JWT Bearer et sont réservées à `ADMIN` (les contrôles métier complémentaires s’appliquent).

- `GET /api/users?page=1&pageSize=20&q=&role=` — liste paginée des comptes. `pageSize` est limité à 100; `q` recherche l’adresse e-mail sans distinction de casse; `role` est l’un des rôles connus. Réponse : `{ "items": [{ "id", "email", "active", "createdAt", "role" }], "page", "pageSize", "total" }`. Aucun hash de mot de passe n’est renvoyé.
- `GET /api/users/roles` — liste les rôles connus `{ "name", "description" }`.
- `POST /api/users` — corps `{ "email": "utilisateur@example.com", "role": "AGENT" }`. Le serveur génère un secret initial imprévisible qui n’est pas communiqué, crée une notification de bienvenue et place un courriel d’invitation dans la file avec un lien à usage unique (30 minutes) pour définir le mot de passe. Aucun mot de passe n’est envoyé en clair. Réponse `201` avec le compte créé sans identifiant secret. E-mail déjà utilisé : `409`.
- `PATCH /api/users/{id}` — corps partiel `{ "role": "TECHNICIEN", "active": true }`; au moins une valeur doit changer. Réponse `200` avec le compte mis à jour. La modification du compte courant est refusée; le dernier ADMIN actif ne peut pas être désactivé ni rétrogradé. Tout changement de rôle ou d’état incrémente `tokenVersion` et révoque les sessions existantes. Les créations et modifications sont journalisées dans `AuditLog`.

### Références — implémenté

Toutes les routes exigent un JWT Bearer et sont réservées à `ADMIN`.

- `GET /api/references` — renvoie `{ "categories": [], "departments": [], "locations": [], "employees": [] }`, avec les champs de chaque modèle et les relations `location.parent` et `employee.department` incluses. Les entrées inactives restent visibles dans cette liste pour préserver l’accès à l’historique.
- `POST /api/references/categories` et `POST /api/references/departments` — corps `{ "code": "INFRA", "name": "Informatique", "description": "..." }`; description optionnelle.
- `POST /api/references/locations` — corps `{ "code": "HQ", "name": "Siège", "description": "...", "parentId": "uuid" }`; `parentId` optionnel et doit cibler un emplacement actif.
- `POST /api/references/employees` — corps `{ "matricule": "EMP001", "firstname": "Awa", "lastname": "Diallo", "type": "EMPLOYEE", "email": "awa@example.com", "phone": "...", "departmentId": "uuid", "position": "..." }`; matricule, prénom, nom et e-mail sont requis; les autres champs sont optionnels. `type` vaut `EMPLOYEE` par défaut et peut être `STAGIAIRE`. Un courriel de bienvenue au nom de la personne est placé dans la file d’envoi. `departmentId`, s’il est fourni, doit cibler un département actif.
- La rubrique « Stagiaires » de l’interface regroupe les employés dont `type` vaut `STAGIAIRE`; ils restent des employés pour les affectations et utilisent les mêmes routes API.
- La livraison des courriels de bienvenue nécessite SMTP et l’application de la migration `20261203120600_add_branded_onboarding_emails`; sans SMTP, les messages restent en attente dans `EmailOutbox`.
- La migration `20261203113800_add_employee_type` ajoute cette colonne et doit être appliquée dans chaque environnement avant d’utiliser les références Employé ou Stagiaire.
- Codes et matricules sont normalisés en majuscules et doivent être uniques; l’e-mail d’employé est normalisé en minuscules. Un doublon renvoie `409`; une référence invalide ou inactive renvoie `400`.
- `PATCH /api/references/categories/{id}`, `/departments/{id}`, `/locations/{id}` et `/employees/{id}` — mises à jour partielles des champs modifiables de chaque type. Les champs sont ceux des routes de création; les champs facultatifs peuvent recevoir `null` pour effacer une valeur nullable. Le type d’un employé peut être `EMPLOYEE` ou `STAGIAIRE`. La hiérarchie des emplacements ne peut pas contenir de cycle et un nouvel emplacement parent doit être actif. Un corps vide est rejeté; identifiant absent : `404`; code ou matricule déjà utilisé : `409`.
- `PATCH /api/references/{categories|departments|locations|employees}/{id}/active` — corps `{ "active": true }` ou `{ "active": false }`; active ou désactive la référence sans supprimer la ligne ni ses liens historiques. Pour un employé, ce booléen correspond au statut `ACTIVE` ou `INACTIVE`. Une référence inactive reste consultable, mais ne peut pas être choisie pour créer de nouveaux liens métier. Une référence inexistante renvoie `404`.
- Les codes et matricules sont modifiables via `PATCH`; ils sont normalisés comme à la création. Les références peuvent être mises en corbeille puis supprimées définitivement par ADMIN depuis la corbeille.

### Corbeille — implémenté

Toutes les routes exigent un JWT Bearer. Les listes et lectures ordinaires excluent les enregistrements mis en corbeille.

- `GET /api/trash` — renvoie `{ "types": [{ "id", "label" }], "items": [{ "id", "type", "label", "details", "deletedAt" }] }`. Les types visibles dépendent du rôle.
- `DELETE /api/trash/{type}/{id}` — met en corbeille, sans suppression physique, un élément autorisé et journalise l’action. Les types sont `EQUIPMENT`, `ASSIGNMENT`, `INCIDENT`, `MAINTENANCE`, `USER`, `CATEGORY`, `DEPARTMENT`, `LOCATION` et `EMPLOYEE`.
- `PATCH /api/trash/{type}/{id}/restore` — restaure un élément de la corbeille si le rôle peut gérer ce type. La réponse contient `{ "id", "type", "restored": true }`.
- `DELETE /api/trash/{type}/{id}/permanent` — ADMIN uniquement; supprime définitivement un enregistrement déjà en corbeille. Si des enregistrements encore présents le référencent, l’API renvoie `409` et ne supprime pas automatiquement les dépendances.
- Les permissions de mise en corbeille et restauration suivent celles du domaine correspondant : ADMIN peut gérer tous les types; les comptes non ADMIN peuvent gérer équipements et incidents selon les droits authentifiés, les affectations pour ADMIN/RESPONSABLE/SUPERVISEUR/AGENT et les maintenances pour ADMIN/TECHNICIEN. Utilisateurs et références sont réservés à ADMIN.
- La migration `20261203093000_add_trash` ajoute `deleted_at` et ses index aux modèles métier. Elle doit être appliquée dans chaque environnement avant d’utiliser la corbeille; elle n’a pas été appliquée à la base locale lors de la dernière vérification.

### Paramètres — implémenté

- `GET /api/settings` — `ADMIN` uniquement; renvoie les paramètres globaux persistés (`organizationName`, `supportEmail`, `currency`, `timeZone`, `notificationsEnabled`, `maintenanceAlerts`, `updatedAt`).
- `PATCH /api/settings` — ADMIN uniquement; corps partiel avec un ou plusieurs de ces champs. `currency` vaut `XOF` ou `EUR`; `timeZone` vaut `Africa/Abidjan` ou `Africa/Lagos`; les options de notification sont booléennes. Un corps vide est rejeté.
- Cette API nécessite la migration `20261127104500_platform_admin_features`, qui crée et initialise la table singleton `app_settings`.
- `notificationsEnabled` désactive la publication des notifications applicatives; `maintenanceAlerts` désactive uniquement les rappels quotidiens de maintenance en retard.

### Notifications — implémenté

- Toutes les routes exigent un JWT Bearer et sont disponibles pour tous les rôles authentifiés. Les consultations et changements sont limités aux notifications du compte courant.
- `GET /api/notifications?view=active|archived|favorites&cursor={uuid}` — retourne jusqu'à 30 éléments de la vue choisie (`active` par défaut), `unreadCount` des notifications actives non lues et `nextCursor` pour charger la page suivante. Les éléments supprimés ne sont jamais listés. La première requête déclenche aussi les rappels de maintenance échue applicables; le tableau de bord peut également les déclencher.
- `PATCH /api/notifications/{id}/read` — marque comme lue une notification non supprimée appartenant au compte courant.
- `PATCH /api/notifications/read-all` — marque comme lues les notifications actives non lues du compte courant.
- `PATCH /api/notifications/bulk` — corps `{ "action": "archive|restore|delete|favorite|unfavorite", "ids": ["uuid"] }`; applique l'action aux notifications non supprimées du compte courant, jusqu'à 100 identifiants. `delete` est une suppression logique qui empêche la réapparition des rappels dédupliqués.
- La page Notifications permet la sélection groupée, l'archivage/restauration, l'ajout/retrait des favoris et la suppression. Les vues Toutes, Favoris et Archives et le chargement des pages suivantes sont persistés par compte.
- Chaque nouvelle notification et rappel applicable génère un e-mail dans la file transactionnelle. SMTP doit être configuré pour assurer la livraison; sans configuration, les messages restent en attente.
- Un compte créé par ADMIN reçoit également une notification de bienvenue dans l’application à sa création, visible dès sa connexion; le courriel d’invitation lui permet de choisir son mot de passe.

### Rapports — implémenté

- `GET /api/reports/filters` — `ADMIN`, `RESPONSABLE`, `SUPERVISEUR`; retourne les catégories, départements et emplacements actifs utilisables comme filtres.
- `GET /api/reports?from=&to=&departmentId=&locationId=&categoryId=` — retourne les indicateurs du parc, des incidents, des maintenances et des affectations selon les filtres. Les dates peuvent être de type date ISO ou date-heure.

### Assistant IA — implémenté

- `POST /api/assistant/chat` — tous les rôles authentifiés. Requête : `{ "message": "Comment déclarer une panne ?", "history": [{ "role": "user", "content": "..." }] }`; `history` est facultatif et limité à 10 messages `user`/`assistant`. La question et chaque message d’historique sont limités à 2 000 caractères. Réponse : `{ "answer": "..." }`.
- Le widget est affiché dans l’espace de chaque compte connecté. L’assistant reçoit du serveur le rôle vérifié du compte pour adapter ses conseils; il répond à partir du guide statique, sans consulter de donnée métier ni exécuter d’action. Les échanges ne sont pas enregistrés par PEEX; la requête OpenAI désactive le stockage de réponse avec `store: false`. Les questions et l’historique sont transmis à OpenAI pour générer la réponse; ne pas y inclure de données confidentielles.
- `OPENAI_API_KEY` est requis dans l’environnement backend; `OPENAI_MODEL` est facultatif et vaut `gpt-4.1-mini` par défaut. Les limites de requêtes OpenAI sont réessayées deux fois; si elles persistent, la route renvoie `503`. Un quota de facturation épuisé est distingué et renvoie un message demandant à un administrateur de vérifier le compte OpenAI. Clé absente ou configuration refusée : `503`; erreur du fournisseur : `502`; délai dépassé : `504`.
- La page frontend `/reports` exporte les indicateurs et répartitions courants en CSV ou PDF; le PDF est généré côté client et ne nécessite pas de route API dédiée.

### Affectations — implémenté

- `GET /api/assignments?page=1&pageSize=20&status=ACTIVE&equipmentId=&q=` — **implémenté** pour `ADMIN`, `RESPONSABLE`, `SUPERVISEUR`, `AGENT`.
- `GET /api/assignments/filters` — **implémenté** pour les mêmes rôles; la liste `employees` contient le champ `type` (`EMPLOYEE` ou `STAGIAIRE`) pour distinguer les bénéficiaires.
- `GET /api/assignments/summary` — **implémenté** pour les mêmes rôles.
- `POST /api/assignments` — `equipmentId`, `beneficiaryType`, l'un de `employeeId` / `departmentId` / `locationId`, `assignedAt`, `comment?` — **implémenté** pour `ADMIN`, `RESPONSABLE`, `SUPERVISEUR`, `AGENT`. Les stagiaires sont des employés de type `STAGIAIRE` et sont affectés via `beneficiaryType: "EMPLOYEE"` et leur `employeeId`.
- `POST /api/assignments/{id}/return` — `returnedAt`, `comment?` — **implémenté** pour `ADMIN`, `RESPONSABLE`, `SUPERVISEUR`, `AGENT`.
- Le serveur renseigne `assignedBy` depuis l'utilisateur authentifié ; le client ne peut pas le fournir.

### Maintenance — implémenté

Toutes les routes exigent un JWT Bearer et sont réservées à `ADMIN` et `TECHNICIEN`. Un administrateur peut gérer toutes les interventions; un technicien ne peut consulter et modifier que celles qui lui sont attribuées. Les changements et créations sont consignés dans `AuditLog`.

#### `GET /api/maintenance`

- Paramètres optionnels : `page` (1 par défaut), `pageSize` (20 par défaut, maximum 100), `status`, `equipmentId`, `incidentId`, `technicianId` (administrateur seulement) et `q`.
- `status` vaut `PLANNED`, `IN_PROGRESS`, `COMPLETED` ou `CANCELLED`. `q` recherche la référence, le type d’intervention, l’équipement, l’incident et l’adresse du technicien.
- Réponse paginée : `{ "items": [], "page": 1, "pageSize": 20, "total": 0 }`.

#### `GET /api/maintenance/filters` et `GET /api/maintenance/summary`

- `/filters` renvoie les équipements non archivés, les incidents non clos portant sur ces équipements et les techniciens actifs. Pour un technicien, la liste de techniciens ne contient que son compte.
- `/summary` renvoie `plannedCount`, `inProgressCount`, `completedThisMonthCount`, `cancelledCount` et `monthlyCost`. Le coût mensuel additionne les interventions terminées pendant le mois UTC courant.

#### `POST /api/maintenance`

- `equipmentId`, `plannedAt` et `interventionType` sont requis; `incidentId`, `diagnosis`, `actions`, `replacedParts`, `repairCost`, `result` et `comment` sont optionnels.
- `ADMIN` doit fournir `technicianId`, qui doit désigner un technicien actif. `TECHNICIEN` est automatiquement attribué à sa propre intervention.
- Une intervention est créée au statut `PLANNED`; sa référence `MAI-{année}-{8 caractères}` est générée par le serveur. L’équipement doit être non archivé; l’incident lié, s’il est fourni, doit concerner le même équipement.

#### `GET /api/maintenance/{id}`

- Renvoie la fiche de l’intervention, l’équipement, l’incident lié, le technicien et l’historique d’audit.

#### `PATCH /api/maintenance/{id}` et `PATCH /api/maintenance/{id}/technician`

- `/id` accepte les champs optionnels `plannedAt`, `interventionType`, `diagnosis`, `actions`, `replacedParts`, `repairCost`, `result`, `comment` et `status`.
- Transitions permises : `PLANNED → IN_PROGRESS ou CANCELLED`; `IN_PROGRESS → COMPLETED ou CANCELLED`. `COMPLETED` et `CANCELLED` sont terminaux. Les dates réelles de début, fin et annulation sont établies par le serveur.
- Une intervention terminée ou annulée ne peut plus être modifiée. `/id/technician` est réservé à `ADMIN`; le technicien cible doit être actif et une intervention clôturée ne peut pas être réattribuée.
- Le démarrage d’une intervention passe l’équipement en `MAINTENANCE`; à la clôture, le résultat `REPAIRED` le rend `FUNCTIONAL`, sinon `DEFECTIVE`. L’annulation d’une intervention en cours restaure son état opérationnel antérieur. Les incidents ouverts peuvent laisser l’équipement `DEFECTIVE` (ou `OUT_OF_SERVICE` s’il l’était déjà). Une intervention en cours garde priorité et impose `MAINTENANCE`.

Les rapports API et les notifications sont décrits dans les sections ci-dessus. La migration `20261130123000_automation_notifications_reports` ajoute la table des notifications et l’état opérationnel précédent nécessaire à l’annulation d’une maintenance en cours. `20261216100000_notification_management` ajoute les états d’archivage, de favoris et de suppression logique.

La migration `20261201140000_password_reset_email_outbox` ajoute les tables `password_reset_tokens` et `email_outbox`. Elle est requise pour les deux routes de récupération et le traitement persistant des e-mails.

## Configuration et initialisation

1. Générer un secret JWT aléatoire avec `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` et le définir dans `backend/.env` comme `JWT_SECRET`.
2. Pour créer l'administrateur initial, définir `BOOTSTRAP_ADMIN_EMAIL` et `BOOTSTRAP_ADMIN_PASSWORD` (12 caractères minimum) dans `backend/.env`.
3. Depuis `backend/`, appliquer les migrations avec `npx prisma migrate dev`, puis lancer `npm run db:seed`.
4. Pour activer les e-mails, définir `SMTP_HOST` et `MAIL_FROM` dans l’environnement backend. `SMTP_PORT` vaut `587` par défaut, `SMTP_SECURE` vaut `false` par défaut; `SMTP_USER` et `SMTP_PASSWORD` sont facultatifs mais doivent être fournis ensemble. `MAIL_REPLY_TO` est facultatif et définit l’adresse où les utilisateurs peuvent répondre depuis leur client de messagerie; ces réponses ne sont pas traitées dans la plateforme. `FRONTEND_URL` définit le domaine cible du lien de récupération. Sans configuration SMTP, les messages restent en attente dans la file. Voir le [guide SMTP](./smtp-configuration.md).
5. La connexion Google est désactivée; ses variables `GOOGLE_CLIENT_ID` et `NEXT_PUBLIC_GOOGLE_CLIENT_ID` restent commentées dans les exemples de configuration.
6. Ne jamais versionner `.env` ni exposer les mots de passe ou identifiants SMTP.
