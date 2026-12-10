import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Briefcase, Building2, UserCog, Users } from "lucide-react";
import { PageHeader, Panel, StatCard } from "@/components/rf/ui-bits";
import { formatDate } from "@/lib/recruit-data";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/_app/admin/")({
  head: () => ({ meta: [
    { title: "Admin dashboard — RecruitFlow" }, { name: "description", content: "Platform overview of all customer companies." },
    { property: "og:title", content: "Admin dashboard — RecruitFlow" }, { property: "og:description", content: "Platform overview of all customer companies." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: AdminDashboard,
});

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

type Row = { id: string; company_id: string | null };
type Company = { id: string; name: string };
type RecentJob = { id: string; title: string; company_id: string; created_at: string };

function AdminDashboard() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [profiles, setProfiles] = useState<Row[]>([]);
  const [jobs, setJobs] = useState<RecentJob[]>([]);
  const [candidateCount, setCandidateCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Platform admins can read every company's rows (RLS: is_platform_admin()).
    void Promise.all([
      supabase.from("companies").select("id, name").order("name"),
      supabase.from("profiles").select("id, company_id"),
      supabase.from("jobs").select("id, title, company_id, created_at").order("created_at", { ascending: false }),
      supabase.from("candidates").select("id", { count: "exact", head: true }),
    ]).then(([c, p, j, cand]) => {
      const firstError = c.error ?? p.error ?? j.error ?? cand.error;
      if (firstError) { setError(firstError.message); return; }
      setCompanies((c.data ?? []) as Company[]);
      setProfiles((p.data ?? []) as Row[]);
      setJobs((j.data ?? []) as RecentJob[]);
      setCandidateCount(cand.count ?? 0);
    });
  }, []);

  const companyName = (id: string) => companies.find((c) => c.id === id)?.name ?? "—";

  return (
    <>
      <PageHeader title="Platform overview" description="All customer companies across RecruitFlow." />
      {error && <p role="alert" className="mb-4 text-sm text-destructive">Could not load the overview: {error}</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Customer companies" value={companies.length} icon={Building2} />
        <StatCard label="User accounts" value={profiles.length} hint="Admins and customers" icon={UserCog} tone="rose" />
        <StatCard label="Jobs" value={jobs.length} hint="Across all customers" icon={Briefcase} tone="peach" />
        <StatCard label="Candidates" value={candidateCount} hint="Across all customers" icon={Users} tone="mint" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Companies" className="lg:col-span-2" action={<Link to="/admin/companies" className="text-sm text-primary">Manage</Link>}>
          <div className="divide-y">
            {companies.map((c) => (
              <div key={c.id} className="py-3 first:pt-0 last:pb-0">
                <p className="truncate font-medium">{c.name}</p>
                <p className="text-xs text-muted-foreground">
                  {plural(profiles.filter((p) => p.company_id === c.id).length, "user")} · {plural(jobs.filter((j) => j.company_id === c.id).length, "job")}
                </p>
              </div>
            ))}
            {companies.length === 0 && !error && <p className="text-sm text-muted-foreground">No companies yet.</p>}
          </div>
        </Panel>
        <Panel title="Latest jobs">
          <ul className="space-y-4 text-sm">
            {jobs.slice(0, 5).map((j) => (
              <li key={j.id}><p>{companyName(j.company_id)} added “{j.title}”</p><p className="text-xs text-muted-foreground">{formatDate(j.created_at)}</p></li>
            ))}
            {jobs.length === 0 && !error && <li className="text-muted-foreground">No jobs yet.</li>}
          </ul>
        </Panel>
      </div>
    </>
  );
}
