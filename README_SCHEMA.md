# Partner Data Schema & Import Logic

This document explains the Prisma data model defined in `prisma/schema.prisma` and the business logic implemented in `scripts/import-partner-data.ts`. It captures how the Hitachi partner ecosystem data—sourced from the supplied Excel workbook/CSV references—is normalized into the backend database.

## Data Intake Overview

The importer expects a workbook named `AMER_Partner Program_Hitachi_2025_OP.xlsx` (or a path passed on the CLI). Each worksheet mirrors one of the CSV snapshots in `dbReference/` and maps to a Prisma model:

| Worksheet / CSV reference | Prisma model(s) | Notes |
| --- | --- | --- |
| `AMER Partner Accounts`, `AMS Partner Acct 9.23.25` | `PartnerAccount` | Golden record for every partner organization. |
| `Registered Sellers` | `RegisteredSeller` | Individuals tied to partner accounts. |
| `Partner Data July` | `PartnerData` | Historical/account metadata snapshots. |
| `DR Report July`, `DR Report Sept 24 25` | `DealRegistrationReport` | Deal registration pipeline. |
| `Drop-down data` | `DropdownEntry` | Reference data for incentive workflows. |
| `Discover CAN NOT PARTICIPATE` | `DiscoverExclusion` | Partners barred from Discover programs. |
| `Certs Latam June`, `Cert LATAM August` | `Certification` | LATAM certification results. |
| `New Report Format` | `IncentiveSubmission` | Incentive claims. |
| `Opp_USA_CA`, `Opp_LATAM` | `OpportunityInsight` | Opportunity and incentive pipeline. |

The importer performs these common steps:

- Normalizes headers via `normalizeKey` to collapse punctuation, whitespace, and case differences.
- Discards rows that do not contain meaningful values (`hasMeaningfulData`).
- Parses typed fields with dedicated helpers: `parseDate`, `parseDecimal`, `parseBoolean`, and `parseString`.
- Resolves partner references through `getPartnerAccountId`. When an identifier is missing, it can synthesize placeholder accounts (see [Partner Account Logic](#partner-account-logic)).

## Domain Model Snapshot

```mermaid
graph TD
  PartnerAccount -- registered sellers --> RegisteredSeller
  PartnerAccount -- partner data snapshots --> PartnerData
  PartnerAccount -- deal registrations --> DealRegistrationReport
  PartnerAccount -- incentive submissions --> IncentiveSubmission
  PartnerAccount -- certifications --> Certification
  PartnerAccount -- opportunities --> OpportunityInsight
  PartnerAccount -- discover exclusions --> DiscoverExclusion
```

*Other models:*

- `User` drives the authentication subsystem (JWT issuance + role-based checks), while `Product` remains a placeholder detached from the partner domain.
- `DropdownEntry` has no foreign keys and functions as a lookup table for UI workflows.

## Entity Details & Business Rules

### PartnerAccount (central hub)
- Holds partner-level attributes (geo, distributor, program level, etc.).
- Indexed via `partnerNumber` and `accountId` (`@unique` in schema). Null values are allowed, so the importer ensures at least one synthetic identifier when both are missing.
- Acts as the parent for almost every domain entity via optional `partnerAccountId` foreign keys.

### RegisteredSeller
- Represents partner-affiliated sellers and their registration state. The importer defaults to "Unknown" full name/emails when absent, while still enforcing non-null Prisma fields.

### PartnerData
- Captures point-in-time business metadata about a partner. Stored as a separate table to preserve historical values like program level or manager assignments.

### DealRegistrationReport
- Tracks deal registrations for partners. Many columns mirror the CRM export (forecast category, revenue, quote status, etc.).
- The importer links each row back to a partner via reseller/bill-to partner numbers. If those identifiers are missing, a placeholder account is synthesized using context from the deal registration row.

### OpportunityInsight
- Holds incentive opportunity data by worksheet (`Opp_USA_CA`, `Opp_LATAM`). Includes fields like quarter, gift amount, and review status.

### IncentiveSubmission
- Contains incentive claim lifecycle data (status, 1099 requirements, notifications). Rows are tied back to a partner using partner number/company name; placeholders are created when necessary.

### Certification
- Stores certification achievements per seller. Affiliation codes and company names are used to locate the related partner; missing IDs trigger placeholder accounts.

### DiscoverExclusion
- Records partners that cannot participate in Discover programs. Imported records maintain the original `createdDate` and source sheet name.

### DropdownEntry
- Static reference data for incentive workflows, capturing region/category/amount combinations. No foreign keys.

### User / Product
- Default NestJS boilerplate models. They are currently unrelated to the partner ecosystem but remain in the schema for completeness.

## Partner Account Logic

`getPartnerAccountId` encapsulates the logic for tying data rows back to `PartnerAccount` records:

1. **Lookup** – Attempts to match by normalized partner number, account ID, or account name (three separate maps).
2. **Creation** – If no match exists:
   - Uses any supplied identifiers.
   - When both partner number and account ID are missing, it generates a synthetic identifier (`generated-<uuid>`).
   - If account name is missing, it builds a context-aware description such as `Generated account for deal registration ...`.
3. **Registration** – Newly created accounts are stored back into the lookup maps to prevent duplicate records later in the import.
4. **Optional records** – Callers can pass `{ required: false }` when linkage is optional (e.g., bill-to partners). In that case rows may be skipped without raising an error.

This approach ensures the database maintains referential integrity even when upstream data is incomplete or inconsistent.

## Import Execution Flow

1. Delete existing domain data in a transaction (ensuring a clean refresh).
2. Load partner accounts first—everything else depends on them.
3. Sequentially import each dependent sheet, always calling `getPartnerAccountId` before inserting child records.
4. Handle reference data (`DropdownEntry`) as simple bulk inserts.
5. Log a summary count after completion for quick sanity checks.

To run the importer locally:

```powershell
npm run db:import-partners
```

You can pass an explicit path to the workbook as the script argument, e.g. `npm run db:import-partners -- ./path/to/workbook.xlsx`.

## Data Quality Considerations

- **Duplicates** – `createMany({ skipDuplicates: true })` is used everywhere to avoid failing on repeated rows.
- **Normalization** – Header normalization tolerates minor spreadsheet changes (extra spaces, underscores, varied casing).
- **Optional fields** – Several Prisma columns remain nullable to reflect source data (e.g., `billToName`, `secondaryPartnerType`). Business logic enforces defaults only when the schema requires non-null.
- **Synthetic accounts** – Placeholder partner accounts facilitate imports in the face of missing identifiers. These can be reconciled later via standard CRM cleanup.

---

This documentation should serve as a reference for developers maintaining the Prisma schema or onboarding new data feeds into the Hitachi partner backend.

## Authentication & Access Control

- `User` records are persisted in the same PostgreSQL database and seeded through `npm run db:seed-admin`. The seed script honours `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_FIRST_NAME`, and `ADMIN_LAST_NAME` environment variables.
- Passwords are hashed with `bcryptjs` and verified during login (`POST /auth/login`). Inactive users (`isActive = false`) are denied access.
- A global JWT guard protects every HTTP route except those flagged with the `@Public()` decorator or matched by `AUTH_PUBLIC_ROUTES`. Patterns accept optional HTTP verbs (e.g. `GET /health`) and support wildcards via `path-to-regexp` syntax. `/docs` and `/docs-json` are always public so that Swagger remains reachable.
- Swagger exposes bearer authentication; obtain a token from `POST /auth/login` and click **Authorize** in the UI to try protected routes.
