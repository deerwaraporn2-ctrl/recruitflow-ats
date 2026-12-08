import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, PageHeader, stageClass } from "@/components/rf/ui-bits";
import { useScopedData } from "@/components/rf/use-scope";
import { jobById, STAGES, type Stage } from "@/lib/demo-data";

export const Route = createFileRoute("/_app/board")({
  head: () => ({ meta: [
    { title: "Recruitment board — RecruitFlow" }, { name: "description", content: "Move candidates through your hiring stages." },
    { property: "og:title", content: "Recruitment board — RecruitFlow" }, { property: "og:description", content: "Move candidates through your hiring stages." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Board,
});

type Card = { key: string; candidateId: string; name: string; headline: string; jobId: string; stage: Stage };

function Board() {
  const { jobs, candidates } = useScopedData();
  const initial = useMemo<Card[]>(() => candidates.flatMap((c) => c.applications.map((a) => ({ key: c.id + a.jobId, candidateId: c.id, name: c.name, headline: c.headline, jobId: a.jobId, stage: a.stage }))), [candidates]);
  const [cards, setCards] = useState(initial);
  const [jobFilter, setJobFilter] = useState("all");
  const [q, setQ] = useState("");
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [overStage, setOverStage] = useState<Stage | null>(null);

  // Prototype: stage changes live in memory until the database is connected.
  const visible = cards.filter((c) => (jobFilter === "all" || c.jobId === jobFilter) && c.name.toLowerCase().includes(q.toLowerCase()));
  const drop = (stage: Stage) => {
    if (dragKey) setCards((prev) => prev.map((c) => (c.key === dragKey ? { ...c, stage } : c)));
    setDragKey(null); setOverStage(null);
  };

  return (
    <>
      <PageHeader title="Recruitment board" description="Drag candidates between stages." />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative sm:w-72"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search candidate name" className="pl-9" aria-label="Search candidate name" /></div>
        <Select value={jobFilter} onValueChange={setJobFilter}>
          <SelectTrigger className="bg-card sm:w-64" aria-label="Filter by job"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All jobs</SelectItem>
            {jobs.map((j) => <SelectItem key={j.id} value={j.id}>{j.title}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="-mx-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0">
        <div className="grid min-w-[72rem] grid-cols-6 gap-4">
          {STAGES.map((stage) => {
            const list = visible.filter((c) => c.stage === stage);
            return (
              <section key={stage} aria-label={stage}
                onDragOver={(e) => { e.preventDefault(); setOverStage(stage); }}
                onDragLeave={() => setOverStage(null)}
                onDrop={() => drop(stage)}
                className={`flex min-h-96 flex-col rounded-xl border bg-muted/60 p-2.5 transition ${overStage === stage ? "ring-2 ring-ring/40" : ""}`}>
                <div className="mb-2.5 flex items-center justify-between px-1">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${stageClass[stage]}`}>{stage}</span>
                  <span className="text-xs text-muted-foreground">{list.length}</span>
                </div>
                <div className="flex flex-1 flex-col gap-2">
                  {list.map((c) => (
                    <article key={c.key} draggable onDragStart={() => setDragKey(c.key)} onDragEnd={() => setDragKey(null)}
                      className={`cursor-grab rounded-lg border bg-card p-3 shadow-xs transition hover:shadow-sm active:cursor-grabbing ${dragKey === c.key ? "opacity-50" : ""}`}>
                      <div className="flex items-center gap-2">
                        <Avatar name={c.name} className="size-7 text-[10px]" />
                        <Link to="/candidates/$candidateId" params={{ candidateId: c.candidateId }} className="min-w-0 truncate text-sm font-medium hover:text-primary">{c.name}</Link>
                      </div>
                      <p className="mt-2 truncate text-xs text-muted-foreground">{jobById(c.jobId)?.title}</p>
                    </article>
                  ))}
                  {list.length === 0 && <p className="py-6 text-center text-xs text-muted-foreground">No candidates</p>}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}
