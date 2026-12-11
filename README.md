# RecruitFlow – mini ATS

RecruitFlow is a small applicant tracking system (ATS) for recruitment agencies and HR teams.
A platform admin creates customer companies and accounts; each customer manages its own jobs and candidates on a kanban board.

**Live demo:** https://recruitflow-ats-nu.vercel.app
Demo logins are shared privately (no credentials in this repo). All companies and candidates in the demo are fictional.

## Features

| # | User story | Where |
|---|---|---|
| 1 | As an admin I can create accounts (admin and customer) | Companies & accounts → New account |
| 2 | As a customer I can log in | Sign-in page |
| 3 | As a customer I can post jobs I'm recruiting for | Jobs → New job |
| 4 | As a customer I can add candidates with profile info (e.g. LinkedIn) | Candidates → Add candidate, candidate profile |
| 5 | As a customer I can see a compact kanban of all my candidates | Recruitment board (drag & drop, saved to the database) |
| 6 | As a customer I can filter the kanban by job and candidate name | Recruitment board filters |
| 7 | As an admin I can do everything a customer can, on their behalf | Company switcher at the top right of Dashboard, Jobs, Candidates and Recruitment board |

**Extra:** jobs have a status (Open / On hold / Closed) with filters, and jobs and candidates can be edited and deleted (with confirmation).

## Tech stack

- **Frontend:** React 19, TypeScript, TanStack Start/Router, Tailwind CSS, shadcn/ui (generated with Lovable, then developed in VS Code)
- **Backend:** Supabase – Auth, PostgreSQL with Row Level Security, and one Edge Function (Deno)
- **Hosting:** Vercel (auto-deploys on every push to `main`)

## How it works

### Data model

| Table | Purpose |
|---|---|
| `companies` | Customer companies |
| `profiles` | One row per user: `role` (`platform_admin` or `customer`) and `company_id` |
| `jobs` | Jobs, each belonging to one company |
| `candidates` | Candidates with name, email, phone and LinkedIn URL |
| `applications` | Links a candidate to a job, with the kanban `stage` |

### Security

- **Row Level Security** on every table: a customer can only read and write rows where `company_id` is their own company; a platform admin can access all rows (`is_platform_admin()`, `current_company_id()` helper functions).
- The browser only uses the public **anon key**. Isolation is enforced in the database, not in the frontend.
- Creating users needs the **service role key**, so it runs in the Edge Function `supabase/functions/admin-create-user`. The function checks that the caller is a logged-in platform admin, validates the input, creates the user with a temporary password and saves the profile. If saving the profile fails, the new user is deleted again.

### Admin acting for a customer

On the recruitment pages (Dashboard, Jobs, Candidates, Recruitment board), admins get a company switcher at the top right ("All companies" by default). Choosing a company scopes the Dashboard, Jobs, Candidates and Board to that company, and new jobs/candidates are created for it.

## Run locally

Requirements: Node 20+, a Supabase project.

```bash
npm install
cp .env.example .env   # then fill in the two values below
npm run dev            # http://localhost:8080
```

`.env`:

```
VITE_SUPABASE_URL=https://<your-project>.supabase.co
VITE_SUPABASE_ANON_KEY=<your anon key>
```

Deploy the Edge Function with the Supabase CLI:

```bash
supabase functions deploy admin-create-user
```

`SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are provided to the function automatically by Supabase. The service role key is never used in the frontend.

## Assumptions

- **Accounts get a temporary password set by the admin** instead of an invitation email. A first customer does not need email delivery, and Supabase's built-in email is heavily rate-limited (custom SMTP would be the next step).
- Each customer user belongs to exactly one company.
- Jobs have a title and a status (Open / On hold / Closed); location and description can be added later. Closed jobs are not offered when adding a candidate.
- Deleting a job removes its cards from the board but keeps the candidates; deleting a candidate removes them and all their cards.
- One candidate can be linked to several jobs; each link has its own kanban stage.
- All demo data is fictional and LinkedIn links are placeholders.

## Built with AI tools

- **Lovable** generated the first UI prototype (with fictional demo data).
- **Codex** and **Claude** were used to debug Supabase Auth and connect the pages to the database, step by step and verified in the browser and the Supabase dashboard.

## Next steps

- Invitation emails via custom SMTP and a "set password" page
- Users can change their own password after the first login
- CV upload (Supabase Storage) and a simple AI-assisted CV assessment
