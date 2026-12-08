# RecruitFlow ATS architecture overview

I reviewed the project files without changing or creating anything. This is a **frontend prototype** for a multi-company applicant tracking system. Its screens and some interactions are implemented, but the project description explicitly says authentication and database integration are planned for later.

## 1. Technologies and frameworks

- **React 19** builds the UI from components.
- **TypeScript** adds types for data such as jobs, candidates, and pipeline stages. The project uses strict TypeScript settings.
- **TanStack Start and TanStack Router** provide the app’s server rendering setup and file-based routing.
- **TanStack Query** is set up at the app root, but the screens I reviewed read directly from the demo data rather than using queries.
- **Vite** runs the development server and builds the app. A Lovable Vite configuration supplies much of the TanStack, Tailwind, and alias setup.
- **Tailwind CSS 4** handles most styling. The design tokens and theme colors are in `src/styles.css`.
- **Radix UI** provides accessible interaction primitives. The project’s `src/components/ui` folder wraps these in reusable components; the collection follows a shadcn-style approach.
- **Lucide React** supplies icons.
- **Vitest and Testing Library** are configured for tests. The one current test checks that `/` matches a route; it does not test the app’s features.

## 2. Folder and file structure

### `src/routes`

Route files define the pages. TanStack Router uses the file and folder names to build URLs.

- `__root.tsx` is the root layout for every route. It loads global CSS and fonts, provides TanStack Query, renders child routes with `<Outlet />`, and defines the general error and not-found screens.
- `_app.tsx` is a **pathless layout route**. It wraps signed-in-style pages with the sidebar, top bar, role context, and main content area. The `_app` name does not appear in the URL.
- `index.tsx` defines `/`, the demo login screen.
- `_app/dashboard.tsx` defines `/dashboard`.
- `_app/jobs.tsx` defines `/jobs`.
- `_app/candidates/index.tsx` defines `/candidates`.
- `_app/candidates/$candidateId.tsx` defines `/candidates/:candidateId`; `$candidateId` is the dynamic URL segment.
- `_app/board.tsx` defines `/board`.
- `_app/admin/index.tsx` defines `/admin`.
- `_app/admin/companies.tsx` defines `/admin/companies`.

`routeTree.gen.ts` is generated from those route files and connects them into a route tree. The routes README says not to edit it by hand.

### `src/components`

- `components/rf` holds RecruitFlow-specific shared pieces:
  - `app-sidebar.tsx` builds the navigation menu and changes which admin links appear based on the demo role.
  - `role-context.tsx` stores the current demo role and exposes it through `useRole()`.
  - `use-scope.ts` filters jobs and candidates according to that role.
  - `ui-bits.tsx` provides small shared display components such as page headers, stat cards, badges, avatars, and panels.
- `components/ui` contains reusable interface building blocks such as buttons, dialogs, tables, tabs, inputs, and selects. Pages compose these into screens.

### `src/hooks`

- `use-mobile.tsx` is a shared responsive-layout hook used by the UI component layer.

### `src/lib`

- `demo-data.ts` defines the prototype’s fictional companies, accounts, jobs, candidates, pipeline stages, and lookup helpers.
- `utils.ts` contains shared utility code, including class name merging.
- `error-capture.ts`, `error-page.ts`, and `lovable-error-reporting.ts` support error handling and reporting.

### Other useful project files

- `package.json` lists dependencies and scripts.
- `vite.config.ts` delegates configuration to Lovable’s TanStack Vite config.
- `tsconfig.json` enables strict typing and maps `@/` to `src/`.
- `src/router.tsx`, `src/start.ts`, and `src/server.ts` configure router creation and the TanStack Start server behavior.
- `src/test` contains the routing test and its test setup.

## 3. How the application and routing fit together

At the outer level, `__root.tsx` provides the shared HTML shell and a `QueryClientProvider`. Its `<Outlet />` is where the selected route renders.

For routes under `_app`, `_app.tsx` adds the application workspace: a role provider, responsive sidebar, top bar, and a second `<Outlet />` for the individual page. For example, `/jobs` renders inside this shared workspace, while `/` renders the login screen outside it.

TanStack’s generated route tree connects the route files. `src/router.tsx` creates the router and a new Query Client for each router instance, which helps keep server-rendered request data separate. The project also has server-side error and CSRF middleware in `src/start.ts`, plus an error-normalizing server entry in `src/server.ts`.

## 4. Main screens and shared components

- **Login (`/`)**: Shows an email and password form. Submitting chooses a destination based on the email domain.
- **Admin dashboard (`/admin`)**: Summarizes companies, accounts, jobs, candidates, and sample recent activity.
- **Companies and accounts (`/admin/companies`)**: Displays demo companies and accounts in tabs. Its create dialogs are presentational.
- **Customer dashboard (`/dashboard`)**: Shows the current workspace’s jobs and candidate pipeline summary.
- **Jobs (`/jobs`)**: Lists jobs with search and status filters.
- **Candidates (`/candidates`)**: Lists candidates with search and links to their detail pages.
- **Candidate detail (`/candidates/:candidateId`)**: Shows contact details, skills, experience, CV metadata, and associated jobs.
- **Recruitment board (`/board`)**: Displays six pipeline columns—New, Screening, Interview, Offer, Hired, and Rejected—with search and job filters. Cards can be dragged between stages.
- **`AppSidebar` and the top bar**: Provide navigation, a demo role switch, a search field, and user display.
- **Shared UI bits**: Keep repeated page structures and visual elements consistent.

## 5. Where demo data comes from

All of the main sample data is defined directly in `src/lib/demo-data.ts` as TypeScript arrays:

- Companies and accounts have fictional names and details.
- Jobs refer to companies using `companyId`.
- Candidates also have a `companyId`, plus applications that connect them to jobs and pipeline stages.
- Helper functions such as `jobById()` and `companyById()` look up related records.

`useScopedData()` in `src/components/rf/use-scope.ts` uses the selected role to filter jobs and candidates. In customer mode, it returns records for the fixed `CURRENT_COMPANY_ID`; in admin mode, it returns all records. This is a local demonstration of the intended tenant behavior, **not an authorization boundary**.

## 6. What works, what is mocked, and what is missing

### Implemented as local UI behavior

- Navigation between the defined routes.
- Demo role switching between admin and customer views.
- Search and status filtering on the jobs page.
- Candidate search on the candidates page.
- Job filtering and name search on the recruitment board.
- Dragging a board card to a different stage in the current page’s React state.
- Candidate profile display and links to the listed LinkedIn URLs.

### Still using mock data or demo behavior

- All companies, accounts, jobs, candidates, applications, and CV details come from static arrays in `demo-data.ts`.
- Login does not verify credentials. The password is not used; the email domain chooses the destination.
- The admin/customer switch changes a frontend context value. It does not represent a signed-in user or enforce access control.
- Board stage changes are held in memory and do not persist to data storage.
- The admin dashboard’s recent activity is hard-coded text.

### Controls that do not yet perform their advertised work

- “New job,” “Add candidate,” “Edit,” “Move stage,” and the CV download control do not currently create, update, move, or download records.
- The company/account create dialogs close, but do not save anything.
- The top-bar search field, notifications button, and “Forgot password?” text have no search, notification, or reset flow connected.

### Important tenant-scope gap

Most workspace pages use `useScopedData()`, but the candidate detail route loads a candidate directly from the full `candidates` array. That means the demo role filter is not applied on that route. This is a prototype limitation and demonstrates why frontend filtering alone cannot provide tenant security. The planned database and Row Level Security setup would need to enforce access on the data side.

There is no Supabase client, authentication flow, database query layer, or CV storage integration in the files reviewed. Those are planned pieces, not implemented functionality.

## 7. How the pieces connect

The main data flow is:

```text
src/lib/demo-data.ts
        ↓
src/components/rf/use-scope.ts  ←  role from role-context.tsx
        ↓
dashboard / jobs / candidates / board pages
        ↓
shared UI components and components/ui
```

The admin pages read the company and account arrays directly. The candidate detail page uses a route parameter to find a candidate in the same static data file. TanStack Router connects each page and nests the workspace pages under `_app.tsx`.

## Files to understand first

A useful reading order is:

1. [src/lib/demo-data.ts](/Users/warapornsuwansukho/Documents/VS%20CODE/DV/recruitflow-ats/src/lib/demo-data.ts) — the data shapes and sample records.
2. [src/routes/__root.tsx](/Users/warapornsuwansukho/Documents/VS%20CODE/DV/recruitflow-ats/src/routes/__root.tsx) — the outer app shell.
3. [src/routes/_app.tsx](/Users/warapornsuwansukho/Documents/VS%20CODE/DV/recruitflow-ats/src/routes/_app.tsx) — the shared workspace layout.
4. [src/components/rf/role-context.tsx](/Users/warapornsuwansukho/Documents/VS%20CODE/DV/recruitflow-ats/src/components/rf/role-context.tsx) and [src/components/rf/use-scope.ts](/Users/warapornsuwansukho/Documents/VS%20CODE/DV/recruitflow-ats/src/components/rf/use-scope.ts) — how the prototype role and tenant-like filtering work.
5. [src/routes/_app/board.tsx](/Users/warapornsuwansukho/Documents/VS%20CODE/DV/recruitflow-ats/src/routes/_app/board.tsx) — a good example of page state, filters, and UI interaction.
6. [src/components/rf/app-sidebar.tsx](/Users/warapornsuwansukho/Documents/VS%20CODE/DV/recruitflow-ats/src/components/rf/app-sidebar.tsx) — how shared navigation uses routes and role state.
7. [src/styles.css](/Users/warapornsuwansukho/Documents/VS%20CODE/DV/recruitflow-ats/src/styles.css) — global styling and design tokens.
8. [src/router.tsx](/Users/warapornsuwansukho/Documents/VS%20CODE/DV/recruitflow-ats/src/router.tsx) — router setup and Query Client creation.

I did not run tests, install packages, or modify files.


## Findings

### 1. Where is the stage stored?

The demo stage is part of each candidate’s `applications` data in [src/lib/demo-data.ts](/Users/warapornsuwansukho/Documents/VS%20CODE/DV/recruitflow-ats/src/lib/demo-data.ts:49). Each application has a `jobId`, a `stage`, and an `appliedAt` date.

That means the stage belongs to a **candidate’s application for a particular job**. A candidate can have multiple applications, each with its own stage.

### 2. What does the board update?

In [src/routes/_app/board.tsx](/Users/warapornsuwansukho/Documents/VS%20CODE/DV/recruitflow-ats/src/routes/_app/board.tsx:23), the board builds its cards from those applications, then copies them into React component state with `useState`.

When you drop a card into another column, the board calls `setCards()` to update that state. React re-renders the board with the new stage.

That update exists only in the board component’s **in-memory React state**. The code does not write it back to `demo-data.ts`, `localStorage`, or a database. On refresh, the component initializes its state from the original demo data again, so the card returns to its starting stage.

### 3. Is there an API endpoint for stage updates?

I searched the source for stage updates, server functions, API routes, fetch calls, local storage, and Supabase. **I found no endpoint or server function for updating an application’s stage**, and no database connection in the reviewed source.

The project has TanStack Start server setup, but that infrastructure is not itself an endpoint for this action. The README also says authentication and database integration are planned for later.

### 4. What would need to change for updates to persist?

The app needs a persistent place to save each application’s stage and code that writes to it. For the planned Supabase setup, the general flow would be:

1. When a card moves, identify the application being changed. A reliable identifier should distinguish the candidate’s application to a job, since one candidate can have more than one.
2. Send the application ID and its new stage to a server function or other database update path.
3. Update the database record, with tenant access enforced by authentication and Row Level Security.
4. Refresh or update the UI from the saved result, and handle errors if the save fails.
5. Load the board from saved application records when it opens, instead of always rebuilding it from static demo data.

For a small demo, `localStorage` could preserve changes in that browser, but it would not provide shared, account-based storage. A database-backed update is the path the project README describes for the real application. No files were modified.


## Multi-tenancy in the current project

The project’s intended model is that Platform Admins can manage every customer company, while customer users can access only their own company’s jobs and candidates. That goal is described in the [README](/Users/warapornsuwansukho/Documents/VS%20CODE/DV/recruitflow-ats/README.md:3). **The current code demonstrates parts of that model with fictional data, but it does not enforce it as a security boundary.**

### 1. How does the app distinguish Admin view from Customer view?

There are two demo mechanisms:

- On the login page, submitting an email ending in `@recruitflow.io` navigates to `/admin`; other addresses go to `/dashboard`. The password is not checked. See [src/routes/index.tsx](/Users/warapornsuwansukho/Documents/VS%20CODE/DV/recruitflow-ats/src/routes/index.tsx:22).
- Inside the workspace, the top bar has an “Admin view” / “Customer view” switch. It changes a React context value and navigates to the matching dashboard. See [src/routes/_app.tsx](/Users/warapornsuwansukho/Documents/VS%20CODE/DV/recruitflow-ats/src/routes/_app.tsx:29).

That switch is explicitly marked as demo-only. It controls what the frontend displays; it does not authenticate a user or prove that user is allowed to see the selected view.

### 2. Where is the currently logged-in user’s role stored?

There is no real logged-in user in this prototype, so there is no authenticated user role.

The current view role is stored in React state inside `RoleProvider`, in [src/components/rf/role-context.tsx](/Users/warapornsuwansukho/Documents/VS%20CODE/DV/recruitflow-ats/src/components/rf/role-context.tsx:7). It starts as `"admin"` and is shared with components through React Context. It resets when that provider is recreated; it is not saved in a database or browser storage.

Separately, `demo-data.ts` has fictional account records with roles such as `"Platform Admin"`, `"Customer Admin"`, and `"Recruiter"`. The UI does not use those account records to decide the active role. The context has only two view modes: `"admin"` and `"customer"`.

### 3. How is a user associated with a customer company?

The demo `Account` type in [src/lib/demo-data.ts](/Users/warapornsuwansukho/Documents/VS%20CODE/DV/recruitflow-ats/src/lib/demo-data.ts:15) has a `companyId` field. Customer accounts use IDs such as `"c1"`; the fictional platform admins have `companyId: null` to represent having access across companies.

However, this association is currently just sample data. The active customer company is separately hard-coded as `CURRENT_COMPANY_ID = "c1"` in that same file. The app does not look up the signed-in person’s account record to determine their company.

### 4. How are jobs and candidates associated with companies?

Each demo job has a `companyId`, as does each demo candidate. Those IDs are intended to connect each record to a company. For example, the sample records use `"c1"`, `"c2"`, and other company IDs.

Candidate applications contain a `jobId` and a stage. That represents a candidate’s application to a job. In the demo types, applications are nested in candidate records; there is no database relationship or foreign-key constraint backing them.

### 5. Does the app actually filter data by company?

Some pages do a **client-side demo filter**. The `useScopedData()` hook in [src/components/rf/use-scope.ts](/Users/warapornsuwansukho/Documents/VS%20CODE/DV/recruitflow-ats/src/components/rf/use-scope.ts:5) returns all jobs and candidates for admin view, or filters them by the fixed `"c1"` company ID for customer view. The dashboard, jobs list, candidate list, and recruitment board use this helper.

That filter is simulated using the static arrays in `demo-data.ts`. It is not based on a signed-in user and cannot secure data: the records are already shipped to the browser, and frontend code can be changed or bypassed.

There is also a specific gap: the candidate detail route looks up a candidate directly from the full demo candidates array, rather than using `useScopedData()`. See [src/routes/_app/candidates/$candidateId.tsx](/Users/warapornsuwansukho/Documents/VS%20CODE/DV/recruitflow-ats/src/routes/_app/candidates/$candidateId.tsx:7). So even the demo filtering is not consistently applied across every route.

### 6. What would be required to enforce company access?

The README says Supabase authentication, PostgreSQL, and Row Level Security are planned, but the reviewed source does not currently contain those integrations. For real tenant isolation, the application would need:

1. **Authentication** that establishes the user’s identity.
2. **A trusted user-to-company and role association**, retrieved from protected account data rather than inferred from an email suffix or selected in a UI toggle.
3. **Database policies**, such as Supabase Row Level Security, that check the authenticated identity and restrict each customer to records for their company. These checks must apply to reads and writes.
4. **Consistent data relationships**: jobs, candidates, and applications should have clear company ownership and valid references. The database should prevent a customer from attaching an application to another company’s job.
5. **Protected CV storage**, with access rules tied to the same company permissions.
6. **Frontend integration** that loads and updates records through authenticated database or server calls. Frontend filters can still improve the user experience, but the database must make the authorization decision.

In short: `companyId` fields and `useScopedData()` illustrate the intended shape of multi-tenancy, but real company isolation requires authorization where the data is stored and served. **No files were modified, created, or deleted.**