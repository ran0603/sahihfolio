# Sahihfolio

> Evidence-led research, Shariah screening methodologies, and sourced comparison of global halal investing routes.

---

## Architecture & Structure

Sahihfolio is built as a web-first monorepo using **pnpm workspaces** and **Turborepo**:

```
sahihfolio/
├─ apps/
│  └─ web/                     # Next.js public app + admin console (Cloudflare-ready)
├─ packages/
│  ├─ database/                # Drizzle schema, migrations, and seed data
│  ├─ shared/                  # Zod schemas, types, constants, and utilities
│  ├─ ui/                      # Shared React components and design tokens
│  └─ config/                  # ESLint, TypeScript, Tailwind, and Prettier configs
├─ .github/
│  └─ workflows/
│     ├─ ci.yml
│     └─ deploy-preview.yml
├─ docs/
│  ├─ product/
│  ├─ engineering/
│  └─ content/
├─ .editorconfig
├─ .env.example
├─ .gitignore
├─ CONTRIBUTING.md
├─ package.json
├─ pnpm-workspace.yaml
├─ turbo.json
└─ README.md
```

---

## Workspace Packages & Apps

| Package / App                              | Description                                                                                    | Technologies                                     |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| [`apps/web`](./apps/web)                   | Next.js App Router public portal (`/`, `/find`, `/screening-report`) + `/admin` review console | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| [`packages/database`](./packages/database) | PostgreSQL models, migrations, and seed scripts                                                | Drizzle ORM, Postgres.js, Drizzle Kit            |
| [`packages/shared`](./packages/shared)     | Shared domain types, Zod validation schemas, constants, and formatting utilities               | TypeScript, Zod                                  |
| [`packages/ui`](./packages/ui)             | Reusable React UI component library based on Sahihfolio brand tokens                           | React 19, TypeScript, Brand Tokens               |
| [`packages/config`](./packages/config)     | Shared tooling configs (TypeScript, ESLint, Tailwind CSS, Prettier)                            | TypeScript, ESLint, Tailwind CSS, Prettier       |

---

## Getting Started

### Prerequisites

- **Node.js**: `>= 24.21.0`
- **pnpm**: `12.4.2` (`corepack enable pnpm`)
- **PostgreSQL**: `16+`

### Installation

```bash
# Clone the repository
git clone https://github.com/ran0603/sahihfolio.git
cd sahihfolio

# Install workspace dependencies
pnpm install
```

### Environment Variables

Copy `.env.example` to `.env` and fill in your local values:

```bash
cp .env.example .env
```

| Variable              | Description                                       |
| --------------------- | ------------------------------------------------- |
| `DATABASE_URL`        | PostgreSQL connection string                      |
| `NEXT_PUBLIC_APP_URL` | Base URL of the web app (`http://localhost:3000`) |
| `RESEND_API_KEY`      | Resend API key for transactional emails           |
| `EMAIL_FROM`          | Sender address for outgoing emails                |
| `ADMIN_EMAIL`         | Admin email address for notifications/access      |

### Database Setup & Seeding

```bash
# Push schema or run migrations
pnpm --filter @sahihfolio/database db:push
# or
pnpm db:migrate

# Seed initial countries and screening reports
pnpm db:seed

# Seed initial providers
pnpm db:seed:providers
```

### Local Development

Start all workspace applications and watchers concurrently with Turborepo:

```bash
pnpm dev
```

The web application will be running at [http://localhost:3000](http://localhost:3000).

---

## Available Scripts

| Command                  | Purpose                                                                         |
| ------------------------ | ------------------------------------------------------------------------------- |
| `pnpm dev`               | Run all apps and packages in dev mode                                           |
| `pnpm build`             | Build all apps and packages for production                                      |
| `pnpm lint`              | Lint workspace source code with ESLint                                          |
| `pnpm typecheck`         | Run TypeScript type checks across the monorepo                                  |
| `pnpm test`              | Run automated test suites                                                       |
| `pnpm test:e2e`          | Run the end-to-end acceptance suite ([details](./apps/web/tests/e2e/README.md)) |
| `pnpm format`            | Format code across the repo with Prettier                                       |
| `pnpm db:migrate`        | Apply pending database migrations                                               |
| `pnpm db:seed`           | Seed initial countries and screening reports                                    |
| `pnpm db:seed:providers` | Seed initial providers                                                          |

---

## Deployment Process

Sahihfolio's web application (`@sahihfolio/web`) is configured for **Cloudflare** deployment using `@opennextjs/cloudflare` and `wrangler`:

```bash
# Build Next.js + OpenNext Cloudflare bundle
pnpm --filter @sahihfolio/web build

# Preview the Cloudflare bundle locally
pnpm --filter @sahihfolio/web preview

# Build and deploy to Cloudflare
pnpm --filter @sahihfolio/web deploy
```

### Pull Request Previews

Pull requests trigger `.github/workflows/deploy-preview.yml`, which spins up a PostgreSQL 16 service, runs `pnpm --filter @sahihfolio/database db:migrate`, and builds `@sahihfolio/web` to verify the deployment bundle.

---

## Content-Review Workflow

Content and screening data are managed through the `/admin` dashboard (`apps/web/app/admin/(dashboard)/`):

- **Countries** (`/admin/countries`): Manage supported jurisdictions and regional availability.
- **Providers** (`/admin/providers`): Review, add, and update halal investing platforms and routes.
- **Screening Reports** (`/admin/screening-reports`): Review submitted Shariah screening reports and manage their publication status.
- **Notifications**: Transactional emails for report submissions and admin alerts are sent via Resend (`RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_EMAIL`).

---

## Documentation

Detailed specifications and guidelines are located in the [`docs/`](./docs) directory:

- [Product Documentation](./docs/product/README.md)
  - [Options Finder Specification](./docs/product/options-finder-spec.md)
  - [MVP GitHub Issues Roadmap](./docs/product/github-issues.md)
  - [MVP Launch Readiness Checklist](./docs/product/launch-checklist.md)
  - [End-to-end acceptance suite](./apps/web/tests/e2e/README.md)
- [Engineering Documentation](./docs/engineering/README.md)
  - [Monorepo Architecture](./docs/engineering/architecture.md)
  - [Shariah Screening Report Dev Plan](./docs/engineering/dev-plan.md)
- [Content & Brand Documentation](./docs/content/README.md)
  - [Brand Book v2.0 (Design tokens, Voice & Tone)](./docs/content/brand-book.md)

---

## Contributing

We welcome contributions! Please review our [Contributing Guide](./CONTRIBUTING.md) for branch naming conventions, development setup, code standards, and the pull request workflow.

---

## License

Private & Proprietary © Sahihfolio.
