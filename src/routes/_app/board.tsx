import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, PageHeader, stageClass } from "@/components/rf/ui-bits";
import { useRole } from "@/components/rf/role-context";
import { STAGES, type Stage } from "@/lib/demo-data";
import { useRecruitData } from "@/lib/recruit-data";
import { supabase } from "@/lib/supabase";

type BoardSearch = { job?: string | undefined };

export const Route = createFileRoute("/_app/board")({
  validateSearch: (search: Record<string, unknown>): BoardSearch => ({
    job: typeof search["job"] === "string" ? search["job"] : undefined,
  }),
  head: () => ({ meta: [
    { title: "Recruitment board — RecruitFlow" }, { name: "description", content: "Move candidates through your hiring stages." },
    { property: "og:title", content: "Recruitment board — RecruitFlow" }, { property: "og:description", content: "Move candidates through your hiring stages." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Board,
});

function Board() {
  const { job: jobFromUrl } = Route.useSearch();
  const { role, companies } = useRole();
  const { jobs, candidates, applications, setApplications, loading, error } = useRecruitData();
  const [jobFilter, setJobFilter] = useState(jobFromUrl ?? "all");
  const [q, setQ] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [overStage, setOverStage] = useState<Stage | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const candidateById = (id: string) => candidates.find((c) => c.id === id);
  const jobById = (id: string) => jobs.find((j) => j.id === id);

  // One card per application (candidate + job). Filters: job and candidate name.
  const visible = applications.filter((a) => {
    const name = candidateById(a.candidate_id)?.full_name ?? "";
    return (jobFilter === "all" || a.job_id === jobFilter) && name.toLowerCase().includes(q.trim().toLowerCase());
  });

  const drop = async (stage: Stage) => {
    const id = dragId;
    setDragId(null);
    setOverStage(null);
    const card = applications.find((a) => a.id === id);
    if (!id || !card || card.stage === stage) return;

    // Optimistic update: move the card now, roll back if the database refuses.
    const previous = applications;
    setApplications((rows) => rows.map((a) => (a.id === id ? { ...a, stage } : a)));
    setSaveError(null);
    const { error: updateError } = await supabase.from("applications").update({ stage }).eq("id", id);
    if (updateError) {
      setApplications(previous);
      setSaveError(`Could not move the card: ${updateError.message}`);
    }
  };

  return (
    <>
      <PageHeader title="Recruitment board" description="Drag candidates between stages. Changes are saved automatically." />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative sm:w-72"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search candidate name" className="pl-9" aria-label="Search candidate name" /></div>
        <Select value={jobFilter} onValueChange={setJobFilter}>
          <SelectTrigger className="bg-card sm:w-64" aria-label="Filter by job"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All jobs</SelectItem>
            {jobs.map((j) => (
              <SelectItem key={j.id} value={j.id}>
                {j.title}{role === "admin" ? ` · ${companies.find((c) => c.id === j.company_id)?.name ?? ""}` : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {loading && <p className="mb-4 text-sm text-muted-foreground">Loading board…</p>}
      {error && <p role="alert" className="mb-4 text-sm text-destructive">Could not load the board: {error}</p>}
      {saveError && <p role="alert" className="mb-4 text-sm text-destructive">{saveError}</p>}
      <div className="-mx-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0">
        <div className="grid min-w-[72rem] grid-cols-6 gap-4">
          {STAGES.map((stage) => {
            const list = visible.filter((a) => a.stage === stage);
            return (
              <section key={stage} aria-label={stage}
                onDragOver={(e) => { e.preventDefault(); setOverStage(stage); }}
                onDragLeave={() => setOverStage(null)}
                onDrop={() => void drop(stage)}
                className={`flex min-h-96 flex-col rounded-xl border bg-muted/60 p-2.5 transition ${overStage === stage ? "ring-2 ring-ring/40" : ""}`}>
                <div className="mb-2.5 flex items-center justify-between px-1">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${stageClass[stage]}`}>{stage}</span>
                  <span className="text-xs text-muted-foreground">{list.length}</span>
                </div>
                <div className="flex flex-1 flex-col gap-2">
                  {list.map((a) => {
                    const name = candidateById(a.candidate_id)?.full_name ?? "Unknown candidate";
                    return (
                      <article key={a.id} draggable onDragStart={() => setDragId(a.id)} onDragEnd={() => setDragId(null)}
                        className={`cursor-grab rounded-lg border bg-card p-3 shadow-xs transition hover:shadow-sm active:cursor-grabbing ${dragId === a.id ? "opacity-50" : ""}`}>
                        <div className="flex items-center gap-2">
                          <Avatar name={name} className="size-7 text-[10px]" />
                          <Link to="/candidates/$candidateId" params={{ candidateId: a.candidate_id }} className="min-w-0 truncate text-sm font-medium hover:text-primary">{name}</Link>
                        </div>
                        <p className="mt-2 truncate text-xs text-muted-foreground">{jobById(a.job_id)?.title}</p>
                      </article>
                    );
                  })}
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
