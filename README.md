<h1 align="center">Hitachi Backend API</h1>

Enterprise-grade NestJS API backed by PostgreSQL and Prisma, delivering partner management, product, and user services with first-class documentation and deployment automation.

## ⚙️ Tech Stack

- **NestJS** 11 (TypeScript) for modular server architecture
- **PostgreSQL** with **Prisma ORM** for relational data access and migrations
- **class-validator / class-transformer** for DTO validation
- **JWT authentication** for protected endpoints (in progress)
- **Swagger** exposed at `/api-docs` for interactive API exploration
- **Railway** deployment configuration for managed hosting

## 🚀 Getting Started

```powershell
npm install
```

Create a `.env` file (see `.env.example`) and set `DATABASE_URL` to your PostgreSQL instance.

Run database migrations and seed reference data from the official workbook:

```powershell
npx prisma migrate deploy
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

Swagger docs are auto-hosted at `http://localhost:3000/api-docs` once the app is running.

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
| `npm run db:import-partners` | Import partner workbook data via Prisma |
| `npm run test` | Execute unit test suite |
| `npm run lint` | Lint codebase with ESLint |

---

Questions or improvements? Open an issue or reach out to the team maintaining the Hitachi backend platform.
