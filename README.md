# Next Play Stageboard

## Production

[Open the live application](https://next-play-sde-assessment.zeh003.workers.dev)

## Prerequisites

- Node.js 20.19 or newer
- Corepack
- A Supabase project

## Local setup

### 1. Clone and install

```bash
git clone https://github.com/Hi9173/next-play-sde-assessment.git
cd next-play-sde-assessment
corepack enable
pnpm install --frozen-lockfile
```

The required pnpm version is declared in `package.json`.

### 2. Configure Supabase

In the Supabase dashboard:

1. Open **Authentication** settings and enable **Allow anonymous sign-ins**.
2. Apply the SQL files in `supabase/migrations` in timestamp order.
3. Copy the project URL and publishable key from the project's API settings.

If the Supabase CLI is configured, the migrations can instead be applied with:

```bash
supabase link --project-ref <project-ref>
supabase db push --dry-run
supabase db push
```

### 3. Configure local environment variables

```bash
cp .env.example .env.local
```

Update `.env.local`:

```dotenv
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_public_key
```

Use only a Supabase publishable key. Never expose or commit a secret or service-role key.

### 4. Start the application

```bash
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173).

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm test` | Run the test suite |
| `pnpm test:watch` | Run tests in watch mode |
| `pnpm typecheck` | Run TypeScript checks |
| `pnpm lint` | Run ESLint |
| `pnpm build` | Create the production build in `dist/` |
| `pnpm deploy` | Deploy the production build with Wrangler |

## Cloudflare deployment setup

Connect the GitHub repository to Cloudflare Workers Builds and configure:

- Root directory: `/`
- Production branch: `main`
- Build command: `pnpm build`
- Deploy command: `pnpm exec wrangler deploy`
- Static asset directory: `dist`

Add these build environment variables for production and preview deployments:

```dotenv
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_public_key
```
