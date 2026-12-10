import { createFileRoute, Link } from "@tanstack/react-router";
import { Briefcase, CalendarClock, Trophy, Users } from "lucide-react";
import { Avatar, PageHeader, Panel, StageBadge, StatCard, stageClass } from "@/components/rf/ui-bits";
import { useRecruitData } from "@/lib/recruit-data";
import { useRole } from "@/components/rf/role-context";
import { STAGES } from "@/lib/demo-data";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({ meta: [
    { title: "Dashboard — RecruitFlow" }, { name: "description", content: "Your recruitment pipeline at a glance." },
    { property: "og:title", content: "Dashboard — RecruitFlow" }, { property: "og:description", content: "Your recruitment pipeline at a glance." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Dashboard,
});

function Dashboard() {
  const { jobs, candidates, applications } = useRecruitData();
  const { user } = useRole();
  const fullName = typeof user?.user_metadata?.["full_name"] === "string" ? (user.user_metadata["full_name"] as string) : "";
  const firstName = fullName.trim().split(" ")[0] || "there";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const apps = applications.map((a) => ({
    ...a,
    candidateName: candidates.find((c) => c.id === a.candidate_id)?.full_name ?? "Unknown candidate",
    jobTitle: jobs.find((j) => j.id === a.job_id)?.title ?? "",
  }));
  const count = (s: string) => apps.filter((a) => a.stage === s).length;
  const max = Math.max(1, ...STAGES.map(count));
  const recent = apps.slice(0, 6); // already sorted newest first

  return (
    <>
      <PageHeader title={`${greeting}, ${firstName}`} description="Here's where your hiring stands today." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Jobs" value={jobs.length} icon={Briefcase} />
        <StatCard label="Active candidates" value={apps.filter((a) => a.stage !== "Hired" && a.stage !== "Rejected").length} icon={Users} tone="rose" />
        <StatCard label="In interview" value={count("Interview")} icon={CalendarClock} tone="peach" />
        <StatCard label="Hired" value={count("Hired")} icon={Trophy} tone="mint" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Panel title="Pipeline by stage" className="lg:col-span-3" action={<Link to="/board" className="text-sm text-primary">Open board</Link>}>
          <div className="space-y-3">
            {STAGES.map((s) => (
              <div key={s} className="grid grid-cols-[6rem_minmax(0,1fr)_2rem] items-center gap-3 text-sm">
                <span className="text-muted-foreground">{s}</span>
                <div className="h-2.5 rounded-full bg-muted"><div className={`h-full rounded-full ${stageClass[s]} border border-current/20`} style={{ width: `${(count(s) / max) * 100}%` }} /></div>
                <span className="text-right font-medium">{count(s)}</span>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Recent applications" className="lg:col-span-2">
          <ul className="space-y-3">
            {recent.map((a) => (
              <li key={a.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                <Avatar name={a.candidateName} />
                <Link to="/candidates/$candidateId" params={{ candidateId: a.candidate_id }} className="min-w-0">
                  <p className="truncate text-sm font-medium">{a.candidateName}</p>
                  <p className="truncate text-xs text-muted-foreground">{a.jobTitle}</p>
                </Link>
                <StageBadge stage={a.stage} />
              </li>
            ))}
            {recent.length === 0 && <li className="text-sm text-muted-foreground">No applications yet. Add a candidate to a job to see it here.</li>}
          </ul>
        </Panel>
      </div>
    </>
  );
}
