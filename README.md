<h1 align="center">Hitachi Backend API</h1>

Enterprise-grade NestJS API backed by PostgreSQL and Prisma, delivering partner management, product, and user services with first-class documentation and deployment automation.

## ⚙️ Tech Stack

- **NestJS** 10 (TypeScript) for modular server architecture
- **PostgreSQL** with **Prisma ORM** for relational data access and migrations
- **class-validator / class-transformer** for DTO validation
- **JWT authentication** protecting every route by default with configurable public exceptions
- **Swagger** exposed at `/docs` for interactive API exploration
- **Railway** deployment configuration for managed hosting

## 🚀 Getting Started

```powershell
npm install
```

Create a `.env` file (see `.env.example`) and set `DATABASE_URL` to your PostgreSQL instance. The API also recognises:

| Variable | Purpose | Default |
| --- | --- | --- |
| `JWT_SECRET` | Symmetric key for signing access tokens. | `change-me` |
| `JWT_EXPIRES_IN` | Token TTL understood by `jsonwebtoken` (e.g. `1h`, `900s`). | `1h` |
| `AUTH_PUBLIC_ROUTES` | Comma-separated list of public route patterns (supports optional HTTP verb e.g. `GET /health`). Swagger (`/docs` & `/docs-json`) is public by default. | — |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Overrides for the seeded administrator account. | `admin@example.com` / `ChangeMe123!` |
| `ADMIN_FIRST_NAME` / `ADMIN_LAST_NAME` | Optional display name overrides for the seeded admin. | `Platform` / `Admin` |

Run database migrations, seed the default administrator, and load partner reference data:

```powershell
npx prisma migrate deploy
npm run db:seed-admin                  # creates or refreshes the admin user
npm run db:import-partners            # loads AMER_Partner Program_Hitachi_2025_OP.xlsx
```

> The import script uses `xlsx` + Prisma to load partner accounts, registrations, certifications, deal registrations, incentives, dropdown metadata, and opportunity insights directly from the provided Excel file. Pass a custom path as an argument if the workbook lives elsewhere.

## 🧑‍💻 Development Workflow

```powershell
# development server
npm run start

# live reload
npm run start:dev

# build production bundle
npm run build
```

Swagger docs are auto-hosted at `http://localhost:3000/docs` once the app is running. Toggle public access with `AUTH_PUBLIC_ROUTES` if you need to lock the UI down.

## ✅ Testing & Quality

```powershell
npm run test          # unit tests
npm run test:e2e      # e2e tests
npm run lint          # lint + auto-fix
```

## ☁️ Railway Deployment

The repository ships with Railway configuration (service, environment, and Prisma migrations) so the API can be promoted to production in minutes:

1. Push the repo to Railway.
2. Configure environment variables (`DATABASE_URL`, JWT secrets, etc.).
3. Railway build steps run `npm install`, `npm run build`, and `npx prisma migrate deploy` automatically.

Once deployed, the same `/api-docs` route provides live Swagger documentation for API consumers.

## 📦 Project Scripts

| Command | Description |
| --- | --- |
| `npm run start` | Start NestJS in development mode |
| `npm run start:dev` | Watch mode with hot reload |
| `npm run build` | Compile TypeScript to JavaScript |
| `npm run db:seed-admin` | Create or refresh the default administrator |
| `npm run db:import-partners` | Import partner workbook data via Prisma |
| `npm run test` | Execute unit test suite |
| `npm run lint` | Lint codebase with ESLint |

---

Questions or improvements? Open an issue or reach out to the team maintaining the Hitachi backend platform.
