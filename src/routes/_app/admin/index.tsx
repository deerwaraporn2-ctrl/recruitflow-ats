import { createFileRoute, Link } from "@tanstack/react-router";
import { Briefcase, Building2, UserCog, Users } from "lucide-react";
import { PageHeader, Panel, StatCard, StatusBadge } from "@/components/rf/ui-bits";
import { accounts, candidates, companies, jobs } from "@/lib/demo-data";

export const Route = createFileRoute("/_app/admin/")({
  head: () => ({ meta: [
    { title: "Admin dashboard — RecruitFlow" }, { name: "description", content: "Platform overview of all customer companies." },
    { property: "og:title", content: "Admin dashboard — RecruitFlow" }, { property: "og:description", content: "Platform overview of all customer companies." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: AdminDashboard,
});

function AdminDashboard() {
  return (
    <>
      <PageHeader title="Platform overview" description="All customer companies across RecruitFlow." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Customer companies" value={companies.length} hint={`${companies.filter((c) => c.status === "Active").length} active`} icon={Building2} />
        <StatCard label="User accounts" value={accounts.length} hint="Admins and customers" icon={UserCog} tone="rose" />
        <StatCard label="Open jobs" value={jobs.filter((j) => j.status === "Open").length} hint="Across all customers" icon={Briefcase} tone="peach" />
        <StatCard label="Candidates" value={candidates.length} hint="In active pipelines" icon={Users} tone="mint" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Companies" className="lg:col-span-2" action={<Link to="/admin/companies" className="text-sm text-primary">Manage</Link>}>
          <div className="divide-y">
            {companies.map((c) => (
              <div key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="truncate font-medium">{c.name}</p>
                  <p className="text-xs text-muted-foreground">{c.type} · {c.plan} · {jobs.filter((j) => j.companyId === c.id).length} jobs</p>
                </div>
                <StatusBadge status={c.status} />
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Recent activity">
          <ul className="space-y-4 text-sm">
            {[
              ["Siam Bridge Recruitment started a trial", "2 days ago"],
              ["Emma Lindqvist added job “DevOps Engineer”", "1 week ago"],
              ["Bluepeak Logistics HR upgraded to Enterprise", "2 weeks ago"],
              ["Copperfield Search was suspended", "1 month ago"],
            ].map(([t, d]) => (
              <li key={t}><p>{t}</p><p className="text-xs text-muted-foreground">{d}</p></li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
