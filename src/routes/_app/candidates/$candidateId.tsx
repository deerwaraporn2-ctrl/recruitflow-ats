import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Download, FileText, Linkedin, Mail, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, Panel, StageBadge } from "@/components/rf/ui-bits";
import { candidates, jobById } from "@/lib/demo-data";

export const Route = createFileRoute("/_app/candidates/$candidateId")({
  loader: ({ params }) => {
    const candidate = candidates.find((c) => c.id === params.candidateId);
    if (!candidate) throw notFound();
    return { candidate };
  },
  head: ({ loaderData }) => {
    const t = loaderData ? `${loaderData.candidate.name} — RecruitFlow` : "Candidate — RecruitFlow";
    return { meta: [
      { title: t }, { name: "description", content: "Candidate profile" }, { name: "robots", content: "noindex" },
      { property: "og:title", content: t }, { property: "og:description", content: "Candidate profile" },
      { property: "og:type", content: "profile" }, { name: "twitter:card", content: "summary_large_image" },
    ] };
  },
  notFoundComponent: () => <div className="py-20 text-center"><p className="font-medium">Candidate not found</p><Link to="/candidates" className="text-sm text-primary">Back to candidates</Link></div>,
  errorComponent: () => <div className="py-20 text-center">Couldn't load this candidate.</div>,
  component: CandidateDetail,
});

function CandidateDetail() {
  const { candidate: c } = Route.useLoaderData();
  return (
    <>
      <Link to="/candidates" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Candidates</Link>
      <div className="mb-6 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-xl border bg-card p-6 shadow-xs sm:flex">
        <Avatar name={c.name} className="size-16 text-lg" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-bold">{c.name}</h1>
          <p className="text-sm text-muted-foreground">{c.headline}</p>
        </div>
        <div className="col-span-2 flex gap-2"><Button variant="outline">Edit</Button><Button>Move stage</Button></div>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <Panel title="Contact">
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-2"><Mail className="size-4 text-muted-foreground" />{c.email}</li>
              <li className="flex items-center gap-2"><Phone className="size-4 text-muted-foreground" />{c.phone}</li>
              <li className="flex items-center gap-2"><MapPin className="size-4 text-muted-foreground" />{c.location}</li>
              <li className="flex min-w-0 items-center gap-2"><Linkedin className="size-4 shrink-0 text-muted-foreground" /><a href={c.linkedin} target="_blank" rel="noreferrer" className="truncate text-primary">{c.linkedin.replace("https://", "")}</a></li>
            </ul>
          </Panel>
          <Panel title="Skills">
            <div className="flex flex-wrap gap-2">{c.skills.map((s) => <span key={s} className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">{s}</span>)}</div>
          </Panel>
          <Panel title="CV">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-lg bg-stage-rejected text-stage-rejected-foreground"><FileText className="size-5" /></div>
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{c.cv.fileName}</p><p className="text-xs text-muted-foreground">{c.cv.size} · uploaded {c.cv.uploadedAt}</p></div>
              <Button size="icon" variant="ghost" aria-label="Download CV"><Download /></Button>
            </div>
          </Panel>
        </div>
        <div className="space-y-6 lg:col-span-2">
          <Panel title="Associated jobs">
            <div className="divide-y">
              {c.applications.map((a) => {
                const j = jobById(a.jobId);
                return (
                  <div key={a.jobId} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0"><p className="truncate font-medium">{j?.title}</p><p className="text-xs text-muted-foreground">{j?.location} · applied {a.appliedAt}</p></div>
                    <StageBadge stage={a.stage} />
                  </div>
                );
              })}
            </div>
          </Panel>
          <Panel title={`Experience · ${c.experienceYears} years`}>
            <ol className="relative space-y-5 border-l pl-5">
              {c.experience.map((e) => (
                <li key={e.role + e.company}>
                  <span className="absolute -left-1.5 mt-1.5 size-3 rounded-full border-2 border-card bg-primary" />
                  <p className="font-medium">{e.role}</p><p className="text-sm text-muted-foreground">{e.company} · {e.period}</p>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>
    </>
  );
}
