# RecruitFlow ATS

RecruitFlow is a multi-tenant Applicant Tracking System (ATS) for recruitment agencies and HR departments.
It is an internal recruitment management platform, NOT a public job-search website.
There are two types of users:
Platform Admin: manages all customer companies, creates admin and customer accounts, and can manage jobs and candidates on behalf of any customer.
Customer: represents a recruitment company or HR department. Each customer can log in and manage only its own jobs and candidates.
I want to build a clean, modern, professional SaaS dashboard with a LIGHT theme, white and warm off-white backgrounds, subtle pastel accents, clear typography and a responsive layout.
The application should include these pages:
Login page.
Platform Admin dashboard.
Companies and Accounts management page.
Customer dashboard.
Jobs management page.
Candidates management page.
Kanban recruitment board with six columns: New, Screening, Interview, Offer, Hired and Rejected.
Candidate detail page as an additional feature.
The candidate detail page should display contact information, LinkedIn URL, skills, experience, CV information and associated jobs.
The Kanban board must support filtering by job and searching by candidate name.
Use a left sidebar for navigation. Use realistic fictional recruitment data for the initial visual prototype.
Use React and TypeScript. We plan to use Supabase for authentication, PostgreSQL database, Row Level Security and CV storage.
IMPORTANT:
Each customer must only see its own company's data.
Platform admins can manage all customers.
Jobs are internal recruitment records and are NOT automatically published to external job boards.
Candidates do not need login accounts.
For now, focus on generating the complete frontend layout, navigation and reusable components with fictional demo data. Do not implement authentication or database integration yet. We will configure Supabase separately and implement real functionality in stages.
Please build the initial application rather than just describing the idea.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/72caecab-0c0c-476c-98f2-e56339b94b1f).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
