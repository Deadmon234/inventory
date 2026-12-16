# PEEX Inventory — contexte de reprise

> **État relu le 16 décembre 2026.** Ce document décrit le code présent dans le dépôt, pas uniquement les fonctionnalités prévues. Les éléments en cours de conception ou absents du code sont signalés comme tels.
>
> **Pour une nouvelle conversation ChatGPT :** joindre ou coller ce document, puis indiquer la modification souhaitée. Vérifier le code source lié avant toute décision technique, car ce récapitulatif peut prendre du retard entre deux mises à jour.

## 1. Objectif et architecture

PEEX Inventory est une application de gestion du patrimoine matériel de PEEX Exchange. Le dépôt contient trois parties :

- **Frontend** : Next.js avec React et TypeScript, dans `frontend/`.
- **Backend** : API NestJS avec TypeScript, dans `backend/`.
- **Base de données** : PostgreSQL, accès via Prisma. Le schéma Prisma et ses migrations sont dans `backend/prisma/`; un script SQL de référence est dans `database/schema.sql`.

En local, les ports configurés par défaut sont `3000` (frontend) et `3001` (API). La documentation des contrats est dans [`docs/api-contract.md`](./api-contract.md) et les modèles métier sont dans [`docs/uml/`](./uml/README.md).

Un guide de lecture du parcours des requêtes, des modules métier, des données et des intégrations est disponible dans [`docs/fonctionnement-plateforme.md`](./fonctionnement-plateforme.md).

Un guide de repérage des notions de programmation objet, des endpoints frontend/backend, des relations Prisma, des contraintes SQL, des index et des migrations est disponible dans [`docs/guide-reperage-technique.md`](./guide-reperage-technique.md).

Versions principales déclarées dans les manifestes : Next.js `16.4.6`, React `19.3.0`, NestJS `12`, Prisma `6.19.3`, TypeScript `5` côté frontend et `6` côté backend. Le backend est configuré en modules ES (`"type": "module"`).

## 2. État fonctionnel réel

### Frontend

- Le menu et l’accès direct aux pages sont filtrés selon le rôle actif : tableau de bord et rapports (ADMIN, RESPONSABLE, SUPERVISEUR), inventaire et incidents (tous), affectations (ADMIN, RESPONSABLE, SUPERVISEUR, AGENT), maintenance (ADMIN, TECHNICIEN), notifications (tous les rôles connectés), gestion des utilisateurs/références/paramètres (ADMIN), aide et profil (tous les rôles connectés). Sur mobile, un bouton ouvre/ferme la navigation complète, toujours filtrée selon le rôle. Une page interdite n’affiche pas son contenu et propose un retour vers l’espace autorisé.
- Après connexion, ADMIN, RESPONSABLE et SUPERVISEUR arrivent au tableau de bord, AGENT aux affectations et TECHNICIEN à la maintenance. Le menu secondaire n’affiche que les sections permises au rôle.
- La page Inventaire est connectée à l’API protégée : liste paginée, recherche, filtres et indicateurs sont chargés depuis PostgreSQL. Tous les utilisateurs authentifiés peuvent consulter les détails d’un équipement et les archives depuis le bouton « Voir les archives ». Les administrateurs peuvent créer, modifier, archiver et désarchiver un équipement sans supprimer son historique; le code inventaire est attribué automatiquement à la création. Ils peuvent aussi ajouter après création des caractéristiques libres nom/valeur; le tableau indique si au moins une caractéristique a été enregistrée. Le champ d’acquisition « Propriétaire » remplace « Fournisseur » et conserve les données existantes par renommage de colonne.
- La page `/login` accepte uniquement le mot de passe. Le code de connexion avec Google est conservé en commentaire côté frontend et backend et n’est pas actif. Après connexion, le JWT d’accès et les informations publiques de l’utilisateur sont conservés dans `sessionStorage`; le jeton d’accès est renouvelé automatiquement au besoin à l’aide d’un cookie HttpOnly limité à la session du navigateur. La fermeture de l’onglet termine la session locale. Une session révoquée ou un compte désactivé provoque toujours une déconnexion; le profil permet aussi la déconnexion manuelle.
- Les pages `/forgot-password` et `/reset-password` permettent de demander un lien de réinitialisation envoyé par e-mail et de définir un nouveau mot de passe; le lien est à usage unique et expire après 30 minutes.
- La page Affectations est reliée à l’API : liste paginée, filtres, résumé, création et restitution sont disponibles pour les rôles autorisés. Le formulaire distingue les employés et les stagiaires et ne propose que les personnes actives du type choisi; les stagiaires restent des employés dans le modèle de données et sont enregistrés avec leur `employeeId`.
- La page Incidents est reliée à l’API : liste, filtres, indicateurs, déclaration, fiche détaillée, historique, attribution du technicien et évolution du statut sont disponibles selon les rôles.
- La page Maintenance est reliée à l’API : planification, liste/recherche/filtres, fiche et historique, édition, démarrage, clôture, annulation et réattribution sont disponibles. Les administrateurs voient toutes les interventions; un technicien ne voit et ne modifie que les siennes.
- Le tableau de bord `/` charge les compteurs d’inventaire, d’affectations, d’incidents et de maintenance, les maintenances échues, les notifications non lues de l’utilisateur, les équipements récemment modifiés et les activités récentes depuis l’API. Le compteur de notifications ouvre `/notifications`. Sans session, les pages protégées affichent un écran d’accès avec les modules de la plateforme et un bouton de connexion, à la place du contenu.
- La page `/reports` affiche les agrégats de l’API rapports avec filtres de période, département, emplacement et catégorie, puis permet d’exporter les données et filtres courants en CSV ou PDF. Elle est réservée à ADMIN, RESPONSABLE et SUPERVISEUR.
- L’assistant flottant PEEX est disponible pour tous les rôles connectés. Le serveur fournit son rôle vérifié au guide de réponse, afin d’adapter les conseils sans lire les données métier ni exécuter d’action. Les questions sont transmises à OpenAI; PEEX ne conserve pas les conversations. Son API est protégée par JWT et nécessite `OPENAI_API_KEY`; `OPENAI_MODEL` est facultatif.
- La cloche du bandeau et la page `/notifications` listent les notifications du compte courant avec le logo PEEX. La page propose des vues paginées Toutes, Favoris et Archives, la sélection multiple, l’archivage/restauration, l’ajout/retrait des favoris et la suppression logique. Ouvrir une notification affiche sa fiche modale, la marque comme lue et propose une navigation vers le module concerné selon le type de message et le rôle; le marquage manuel et global reste disponible.
- Dans le tableau de l’inventaire, ADMIN peut sélectionner plusieurs équipements de la page courante et appliquer en lot l’archivage ou la restauration, avec confirmation et indication des erreurs partielles.
- Les tableaux métier et de synthèse prennent en charge la sélection multiple et des actions groupées de mise en corbeille; les synthèses ciblent leurs enregistrements métier. La page `/trash` permet de filtrer par type et de restaurer les éléments, avec suppression définitive réservée à ADMIN. Les actions par ligne restent disponibles. Les détails longs de Références se replient à la ligne, y compris les chaînes sans espaces.
- La page `/team` est le module des utilisateurs : recherche et filtre par rôle, pagination, création de comptes, attribution/modification des rôles et activation/désactivation. La création envoie une invitation avec un lien à usage unique de 30 minutes pour définir un mot de passe; aucun mot de passe initial n’est communiqué. Le nouveau compte reçoit aussi une notification de bienvenue. Les changements de rôle ou d’état révoquent les jetons existants; l’interface empêche la modification du compte courant.
- La page `/references` présente à l’ADMIN cinq rubriques — catégories, départements, emplacements, employés et stagiaires — avec recherche et filtre actif/inactif. Employés et stagiaires partagent le modèle Employé et les affectations, et sont distingués par leur type. L’e-mail est obligatoire à la création et un message de bienvenue structuré récapitule le profil, le matricule et les coordonnées renseignées. La création et la modification se font dans une fenêtre modale; un employé peut être reclassé comme stagiaire et inversement. L’activation ou la désactivation conserve l’historique. Les codes/matricules sont générés automatiquement et conservés lors d’une modification.
- La page `/settings` charge les paramètres persistés; seul ADMIN peut les consulter et les modifier. Les valeurs sont le nom de l’organisation, l’e-mail de support, la devise, le fuseau horaire et deux options de notification.
- Les boutons d’action suivent les droits API : les équipements sont modifiables uniquement par ADMIN; les affectations le sont par ADMIN, RESPONSABLE, SUPERVISEUR et AGENT; les incidents peuvent être déclarés par tout rôle, mais traités par ADMIN ou le technicien responsable; la maintenance est réservée à ADMIN et TECHNICIEN, avec les interventions du technicien limitées à celles qui lui sont attribuées.
- Présentation responsive en CSS dans `frontend/src/app/globals.css`; langue et métadonnées dans `frontend/src/app/layout.tsx`; logo PEEX moderne dans `frontend/public/Logo PeeX Inventory moderne.png`, utilisé dans l’interface et les messages e-mail de notification.
- Les fenêtres de formulaire des affectations, incidents et utilisateurs s’ouvrent en mode modal natif au-dessus de la barre latérale, avec un arrière-plan assombri et flouté.
- `NEXT_PUBLIC_API_URL` est défini dans `frontend/.env.example` et utilisé par le client API. `NEXT_PUBLIC_GOOGLE_CLIENT_ID` est conservé uniquement en commentaire dans l’exemple de configuration.

### Backend

- L’application Nest démarre dans `backend/src/main.ts`, active la validation globale (`whitelist`, `forbidNonWhitelisted`, `transform`), CORS pour `FRONTEND_URL` et écoute sur `PORT` (3001 par défaut).
- Sous Windows, arrêter le processus Nest avant `npx prisma generate` pour libérer `query_engine-windows.dll.node`; cette génération ne nécessite pas de réinitialiser la base.
- Authentification réellement implémentée dans `backend/src/auth/` :
  - `POST /api/auth/login` : vérifie un utilisateur actif et son mot de passe bcrypt; renvoie un JWT Bearer de 15 minutes et les informations publiques de l’utilisateur, puis place le jeton de renouvellement dans un cookie HttpOnly de session.
  - `POST /api/auth/refresh` : vérifie le jeton de renouvellement, le statut du compte et `tokenVersion`; émet un nouveau JWT d’accès. Le client l’appelle automatiquement après l’expiration du JWT courant.
  - `GET /api/auth/me` : exige un Bearer JWT valide.
  - `POST /api/auth/logout` : incrémente `tokenVersion`, révoquant les jetons et sessions de renouvellement déjà émis pour cet utilisateur, puis efface le cookie; réponse 204.
  - `POST /api/auth/forgot-password` et `POST /api/auth/reset-password` : demandent un lien à usage unique, puis valident son empreinte et son expiration avant de changer le mot de passe et révoquer les sessions existantes.
  - Le guard relit l’utilisateur, son statut actif, son rôle et la version de jeton en base à chaque requête protégée. CORS autorise les requêtes avec identifiants pour permettre l’envoi du cookie de session.
- Gestion de l’inventaire implémentée dans `backend/src/equipments/` :
  - `GET /api/equipments` renvoie une liste paginée avec recherche et filtres, protégée par JWT.
  - `GET /api/equipments/filters` renvoie les catégories, départements et emplacements actifs.
  - `GET /api/equipments/summary` calcule les compteurs d’équipements actifs et d’affectations en base.
  - `GET /api/equipments/:id` renvoie le détail; `POST` crée et `PATCH` modifie un équipement. Ces écritures sont réservées au rôle `ADMIN`, valident les références actives et les valeurs métier. `POST` génère un code `PEEX-` séquentiel depuis une séquence PostgreSQL initialisée après les codes existants.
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
- Tableau de bord implémenté dans `backend/src/dashboard/` : `GET /api/dashboard/summary` génère d'abord les rappels quotidiens de maintenance échue selon les paramètres, puis calcule les compteurs, les maintenances planifiées en retard et les notifications actives non lues de l'utilisateur courant, et renvoie les équipements récents et les activités issues des affectations, incidents et interventions.
- Notifications persistées implémentées dans `backend/src/notifications/` : publication dédupliquée sur les événements d'incidents et de maintenance, rappels quotidiens des maintenances échues, notification de bienvenue au nouvel utilisateur, liste paginée et actions groupées de lecture, archivage/restauration, favoris et suppression logique. Les données restent propres au compte authentifié. Les notifications de nouvel incident saluent chaque destinataire par son nom d’employé/stagiaire si son adresse e-mail correspond sans ambiguïté; le message nomme l’appareil et son code. Les messages de maintenance précisent l’intervention, l’équipement (nom et code) et sa référence, dans un format descriptif cohérent avec celui des incidents. Sans correspondance unique, une formule neutre est utilisée. Les e-mails correspondants sont insérés de façon transactionnelle dans la file persistante `EmailOutbox`.
- Corbeille implémentée dans `backend/src/trash/` : liste des éléments supprimés logiquement, mise en corbeille, restauration et purge définitive ADMIN. `TrashModule` importe `AuthModule` pour résoudre les dépendances des guards JWT et rôles au démarrage. Les actions sont limitées selon les permissions métier et journalisées; une clé étrangère bloquante provoque un conflit explicite plutôt qu'une suppression implicite des dépendances. Les listes, compteurs, rapports, tableaux de bord, rappels et authentification excluent les enregistrements supprimés.
- Envoi d’e-mails SMTP implémenté dans `backend/src/email/` : un worker traite la file `EmailOutbox`, retente les échecs avec délai progressif et conserve les messages si SMTP n’est pas configuré. Les courriels de bienvenue et notifications sortent en HTML avec logo PEEX et couleurs vert/jaune-vert. Les comptes reçoivent un lien de choix du mot de passe à usage unique; les employés/stagiaires reçoivent un e-mail de bienvenue avec récapitulatif ordonné du type de profil, du nom, du matricule et, si disponibles, du département, de la fonction et du téléphone. `SMTP_HOST` et `MAIL_FROM` sont requis pour la livraison; `SMTP_PORT` vaut 587 par défaut, `SMTP_SECURE` vaut false par défaut, et `SMTP_USER`/`SMTP_PASSWORD` sont facultatifs mais doivent être fournis ensemble. `MAIL_REPLY_TO` permet d’indiquer une boîte de réponse externe. Les liens utilisent `FRONTEND_URL`; le guide de configuration est dans [`docs/smtp-configuration.md`](./smtp-configuration.md).
- Rapports implémentés dans `backend/src/reports/` : filtres actifs et agrégats du parc, des incidents, des maintenances et des affectations selon période, département, emplacement et catégorie.
- Assistant implémenté dans `backend/src/assistant/` : `POST /api/assistant/chat` est accessible à tous les rôles authentifiés; le service transmet à OpenAI les questions, l’historique limité et le rôle du compte vérifié pour produire une réponse adaptée au guide PEEX, sans lecture de données métier ni outils d’action. `OPENAI_API_KEY` est requis et `OPENAI_MODEL` facultatif; les réponses sont envoyées avec `store: false`.
- Administration des utilisateurs implémentée dans `backend/src/users/` : `GET /api/users` liste les comptes avec pagination, recherche et filtre par rôle; `GET /api/users/roles` fournit les rôles; `POST /api/users` crée un compte; `PATCH /api/users/:id` change rôle et/ou statut. Les opérations sensibles sont journalisées et le dernier ADMIN actif est protégé.
- Références implémentées dans `backend/src/references/` : `GET /api/references` liste les références actives et inactives; les routes POST/PATCH gèrent catégories, départements, emplacements et employés. `Employee.type` distingue les employés (`EMPLOYEE`, valeur par défaut) des stagiaires (`STAGIAIRE`), affichés dans une rubrique dédiée et sélectionnables séparément comme bénéficiaires d’affectation. Les routes activent/désactivent les enregistrements sans suppression physique. Les codes/matricules sont normalisés et uniques; les références liées sont vérifiées.
- Paramètres implémentés dans `backend/src/settings/` : `GET /api/settings` lit l’unique ligne `app_settings`; `PATCH /api/settings` permet à ADMIN de mettre à jour les champs autorisés.
- L’API des affectations exige désormais un rôle autorisé aussi pour les routes de lecture, de filtres et de résumé; les techniciens ne peuvent pas contourner le menu en appelant directement ces endpoints.
- `RolesGuard` laisse passer ADMIN sur toute route protégée par `@Roles`; les autorisations des autres rôles restent inchangées. Les contrôles métier complémentaires (par exemple, transitions et protection du dernier administrateur) restent appliqués.
- La route `GET /` est toujours le contrôleur d’exemple Nest et renvoie `Hello World!`.
- NestJS Observe est configuré pour ne transmettre des données qu’en production (`NODE_ENV=production`), afin d’éviter les erreurs de résolution du collecteur en développement local. La liaison locale a été effectuée par l’utilisateur avec `npx @nestjs/observe link`; les secrets restent dans `backend/.env`.

### Fonctions encore planifiées

Les parcours métier complets des transitions d’incident et de maintenance restent à valider. La livraison d’e-mails nécessite une configuration SMTP valide dans l’environnement backend. Les réponses aux e-mails ne sont pas encore reçues ni traitées dans PEEX Inventory; `MAIL_REPLY_TO` les dirige uniquement vers une boîte de messagerie surveillée.

## 3. Modèle de données

Le schéma Prisma courant (`backend/prisma/schema.prisma`) contient les modèles :

- `Role`, `User` : rôles et comptes, utilisateurs désactivables et révocation des JWT via `tokenVersion`.
- `Department`, `Employee`, `Category`, `Location` : références organisationnelles et catégories; `Employee.type` distingue `EMPLOYEE` et `STAGIAIRE`; les localisations peuvent être hiérarchiques.
- `Equipment` : identité, catégorie, informations d’acquisition, état opérationnel et statut administratif. Le champ `owner` désigne le propriétaire; les codes `PEEX-` attribués à la création utilisent la séquence PostgreSQL `equipment_inventory_code_seq`.
- `EquipmentCharacteristic` : caractéristiques supplémentaires libres (nom et valeur) rattachées à un équipement, uniques par nom pour cet équipement.
- `Assignment` : affectation à un employé, département ou emplacement, avec émetteur, dates et statut.
- `Incident` : référence, équipement, déclarant, technicien, priorité et état.
- `MaintenanceRecord` : intervention, référence, planification, états, dates réelles, diagnostic, actions, pièces, coûts et résultat.
- `Notification` : notifications persistées par utilisateur, dédupliquées par événement et marquables comme lues.
- `PasswordResetToken` : empreinte unique d’un jeton de récupération, associée à un compte et à une date d’expiration.
- `EmailOutbox` : e-mails texte et HTML persistés avant envoi, avec déduplication, destinataire de compte facultatif, état de traitement, compteur de tentatives et date de prochain essai.
- `deletedAt` sur les modèles User, Department, Employee, Category, Location, Equipment, Assignment, Incident et MaintenanceRecord : suppression logique utilisée par la corbeille.
- `AuditLog` : journal d’audit générique.
- `AppSetting` : paramètres globaux de la plateforme, singleton `app_settings` avec identifiant fixe `1`.

Les identifiants sont des UUID. PostgreSQL est configuré dans Prisma; l’URL est fournie par `DATABASE_URL`. Les migrations ajoutent l’authentification (`20261126125754_add_auth_token_version`), les contraintes des affectations (`20261127075822_add_assignment_constraints`), le cycle de maintenance (`20261127094500_add_maintenance_workflow`), la séquence des codes inventaire (`20261203123500_add_equipment_inventory_code_sequence`) et les caractéristiques/propriétaire (`20261203132000_add_equipment_characteristics_and_owner`) après la migration initiale. Les migrations de séquence et de caractéristiques/propriétaire ont été appliquées à la base PostgreSQL locale; les autres environnements doivent les appliquer avant d’utiliser les créations d’équipements et les caractéristiques.
La migration Maintenance renseigne une référence pour les anciennes interventions et déduit leur état initial de `ended_at`; elle rend `started_at` nullable pour permettre la planification. Elle est appliquée à la base PostgreSQL locale; les autres environnements doivent l’appliquer avant d’utiliser l’API Maintenance. La migration `20261127104500_platform_admin_features` crée `app_settings` et insère ses valeurs initiales; elle a été appliquée à la base PostgreSQL locale. Les autres environnements doivent l’appliquer avant d’utiliser les paramètres.

La migration `20261130123000_automation_notifications_reports` ajoute le stockage des notifications et l’état opérationnel précédent d’une intervention. Elle est appliquée à la base PostgreSQL locale; les autres environnements doivent l’appliquer avant d’utiliser le tableau de bord, les notifications et l’annulation d’une maintenance en cours.

La migration `20261216100000_notification_management` ajoute les états d’archivage, de favoris et de suppression logique des notifications. Elle doit être appliquée dans chaque environnement avant d’utiliser les nouvelles vues et actions de notification; elle n’a pas été appliquée localement pour cette évolution.

La migration `20261201140000_password_reset_email_outbox` crée les tables `password_reset_tokens` et `email_outbox`. Elle est appliquée à la base PostgreSQL locale; les autres environnements doivent l’appliquer avant d’utiliser la récupération du mot de passe ou l’envoi des e-mails.

La migration `20261203093000_add_trash` ajoute `deleted_at` et ses index aux modèles métier listés ci-dessus. Elle est appliquée à la base PostgreSQL locale; les autres environnements doivent l’appliquer avant d’utiliser la page Corbeille.

La migration `20261203113800_add_employee_type` ajoute le type `EMPLOYEE`/`STAGIAIRE` aux employés; les lignes existantes deviennent `EMPLOYEE`. Elle a été appliquée à la base PostgreSQL locale le 3 décembre 2026; les autres environnements doivent l’appliquer avant d’utiliser la rubrique Stagiaires.

La migration `20261203120600_add_branded_onboarding_emails` permet les e-mails sans compte utilisateur associé et ajoute le contenu HTML à `EmailOutbox`. Elle a été appliquée à la base PostgreSQL locale le 3 décembre 2026; les autres environnements doivent l’appliquer avant d’activer les messages de bienvenue.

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

- `backend/.env` : `DATABASE_URL`, `PORT`, `FRONTEND_URL`, `JWT_SECRET`, `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` et les paramètres SMTP décrits dans [`docs/smtp-configuration.md`](./smtp-configuration.md); `MAIL_REPLY_TO` est facultatif. L’assistant nécessite `OPENAI_API_KEY`; `OPENAI_MODEL` est facultatif. Observe peut utiliser `OBSERVE_APP_KEY` et `OBSERVE_APP_SECRET`. `GOOGLE_CLIENT_ID` reste désactivé et commenté dans `.env.example`.
- `frontend/.env.local` : `NEXT_PUBLIC_API_URL`. `NEXT_PUBLIC_GOOGLE_CLIENT_ID` reste désactivé et commenté dans `.env.example`.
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

Pour la sélection multiple globale, les suppressions réversibles et la corbeille : les 66 tests unitaires backend passent; build/lint backend, validation Prisma, build frontend et lint ESLint ciblé sur les fichiers concernés passent. `TrashModule` importe le module d’authentification afin de fournir `JwtService` aux guards. La migration `20261203093000_add_trash` n’a pas été appliquée localement; aucun test e2e PostgreSQL ni parcours navigateur authentifié n’a été exécuté pour cette évolution.

Pour la rubrique Stagiaires : validation Prisma, type-check des sources backend (`tsconfig.build.json`), type-check et lint ciblé frontend, lint du module références et les trois tests unitaires ciblés passent. Le type-check général du backend signale aussi des erreurs préexistantes dans `auth.service.spec.ts` et les configurations Vitest. La migration `20261203113800_add_employee_type` est appliquée localement; le statut des migrations est à jour et les quatre requêtes de liste des références ont été vérifiées en PostgreSQL. Aucun test e2e ni parcours navigateur authentifié n’a été exécuté.

Pour les caractéristiques d’équipement et le champ propriétaire : la migration `20261203132000_add_equipment_characteristics_and_owner` et celle de séquence inventaire sont appliquées localement; `prisma migrate status` indique que la base est à jour. Validation Prisma, type-check backend, lint ciblé, 17 tests unitaires ciblés, type-check frontend, lint ESLint ciblé et `git diff --check` passent. La configuration Observe ne transmet les données qu’en production; aucun test e2e ni parcours navigateur authentifié n’a été exécuté.

Pour la sélection des stagiaires comme bénéficiaires d’affectation : type-check backend, lint ciblé, 8 tests du service affectations, type-check frontend, lint ESLint ciblé et `git diff --check` passent. Le stagiaire reste enregistré comme un bénéficiaire `EMPLOYEE` référencé par son `employeeId`; aucune migration n’est nécessaire. Aucun test e2e ni parcours navigateur authentifié n’a été exécuté.

Pour le message des notifications de nouvel incident : type-check backend, lint ciblé, 11 tests ciblés incidents/notifications et `git diff --check` passent. Le destinataire reçoit une salutation nominative si son e-mail correspond à un profil employé/stagiaire unique; le courriel présente ensuite le nom et le code de l’appareil sans répéter la salutation. Sans correspondance, le message conserve une formule neutre. Aucun test e2e ni envoi SMTP réel n’a été exécuté.

Pour le renouvellement des sessions : type-check backend, lint ciblé, 10 tests d’authentification, type-check frontend, lint ESLint ciblé et `git diff --check` passent. Un cookie HttpOnly de session renouvelle les JWT d’accès expirés; déconnexion manuelle, révocation du compte et fermeture de l’onglet restent effectives. Aucune migration ni validation e2e navigateur n’a été effectuée.

Pour l’assistant IA PEEX : les cinq tests ciblés vérifient la validation de la requête, le cadrage documentaire, la transmission à OpenAI, l’absence de stockage des réponses et les erreurs fournisseur. Le type-check backend sans génération de `dist`, le lint backend ciblé, le build frontend et le lint frontend ciblé passent. Aucun appel réel à OpenAI n’a été exécuté pendant la validation; l’environnement doit fournir `OPENAI_API_KEY`.

Pour l’accès IA par rôle et la gestion des notifications : les cinq rôles sont transmis par la session authentifiée à l’assistant; les notifications disposent de vues paginées, d’actions groupées propres au compte et d’un compteur cohérent après archivage/suppression. Les tests backend ciblés, la validation Prisma, le type-check backend/frontend, les linters ciblés et `git diff --check` passent. La migration `20261216100000_notification_management` n’a pas été appliquée localement; aucun parcours navigateur authentifié ni appel OpenAI réel n’a été exécuté.

Pour les erreurs HTTP 429 de l’assistant : les limites transitoires sont réessayées deux fois et les erreurs `insufficient_quota` sont séparées des limites de débit avec un message indiquant de vérifier la facturation. Des tests couvrent les deux chemins; aucun appel réel à OpenAI n’a été effectué.

Pour la désactivation de la connexion Google : l’implémentation frontend/backend, ses tests et ses exemples de configuration sont commentés ou retirés afin que seule la connexion par mot de passe reste disponible. Aucun identifiant client Google ni secret n’est nécessaire.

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
