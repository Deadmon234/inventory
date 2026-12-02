# PEEX Inventory

Plateforme Next.js + NestJS + PostgreSQL pour gérer les ressources matérielles de PEEX Exchange.

## Structure

- `frontend/` : interface Next.js.
- `backend/` : API REST NestJS.
- `database/schema.sql` : script PostgreSQL de référence.
- `docs/uml/` : cas d'utilisation, classes, MCD et MLD.
- `docs/project-context.md` : état actuel du frontend, du backend, de la base de données et guide de reprise pour une nouvelle conversation.

## Démarrage

Backend :

```powershell
cd backend
npm install
Copy-Item .env.example .env
npx prisma generate
npx prisma migrate dev --name init
npm run db:seed
npm run start:dev
```

Sous Windows, arrêtez le serveur Nest (`Ctrl+C`) avant de relancer `npx prisma generate` : le processus peut verrouiller la DLL du moteur Prisma. Cette opération ne nécessite pas de réinitialiser la base de données.

Avant le seed, renseigner dans `backend/.env` un `JWT_SECRET` aléatoire de 32 octets minimum (générable avec `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`). Pour créer le premier administrateur, renseigner aussi `BOOTSTRAP_ADMIN_EMAIL` et `BOOTSTRAP_ADMIN_PASSWORD` (12 caractères minimum). La spécification des contrats est dans [docs/api-contract.md](./docs/api-contract.md).

Frontend :

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
npm run dev
```

URLs locales :

- Frontend : http://localhost:3000
- API : http://localhost:3001

Génère un secret JWT aléatoire :

node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
