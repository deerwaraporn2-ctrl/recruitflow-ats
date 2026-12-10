import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Linkedin, Mail, Phone } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, Panel } from "@/components/rf/ui-bits";
import { STAGES, type Stage } from "@/lib/demo-data";
import { formatDate, toStage, type ApplicationRow, type CandidateRow, type JobRow } from "@/lib/recruit-data";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/_app/candidates/$candidateId")({
  head: () => ({ meta: [
    { title: "Candidate — RecruitFlow" }, { name: "description", content: "Candidate profile" }, { name: "robots", content: "noindex" },
  ] }),
  component: CandidateDetail,
});

function CandidateDetail() {
  const { candidateId } = Route.useParams();
  const [candidate, setCandidate] = useState<CandidateRow | null>(null);
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Loaded in the browser (not in a route loader) because the Supabase session lives in the browser.
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data: cand, error: candError } = await supabase
      .from("candidates")
      .select("id, company_id, full_name, email, phone, linkedin_url, created_at")
      .eq("id", candidateId)
      .maybeSingle();
    if (candError || !cand) {
      setError(candError?.message ?? "Candidate not found.");
      setLoading(false);
      return;
    }
    const [appsResult, jobsResult] = await Promise.all([
      supabase.from("applications").select("id, company_id, job_id, candidate_id, stage, created_at").eq("candidate_id", candidateId),
      supabase.from("jobs").select("id, title, company_id, created_at").eq("company_id", cand.company_id).order("title"),
    ]);
    setCandidate(cand as CandidateRow);
    setApplications(((appsResult.data ?? []) as ApplicationRow[]).map((a) => ({ ...a, stage: toStage(a.stage) })));
    setJobs((jobsResult.data ?? []) as JobRow[]);
    setError(appsResult.error?.message ?? jobsResult.error?.message ?? null);
    setLoading(false);
  }, [candidateId]);

  useEffect(() => { void load(); }, [load]);

  const changeStage = async (applicationId: string, stage: Stage) => {
    const previous = applications;
    setApplications((rows) => rows.map((a) => (a.id === applicationId ? { ...a, stage } : a)));
    const { error: updateError } = await supabase.from("applications").update({ stage }).eq("id", applicationId);
    if (updateError) { setApplications(previous); setError(updateError.message); }
  };

  const addToJob = async (jobId: string) => {
    if (!candidate) return;
    const { error: insertError } = await supabase.from("applications").insert({ company_id: candidate.company_id, job_id: jobId, candidate_id: candidate.id, stage: "New" });
    if (insertError) setError(insertError.message);
    else void load();
  };

  if (loading) return <div className="py-20 text-center text-sm text-muted-foreground">Loading candidate…</div>;
  if (!candidate) {
    return <div className="py-20 text-center"><p className="font-medium">{error ?? "Candidate not found"}</p><Link to="/candidates" className="text-sm text-primary">Back to candidates</Link></div>;
  }

  const jobTitle = (id: string) => jobs.find((j) => j.id === id)?.title ?? "Unknown job";
  const availableJobs = jobs.filter((j) => !applications.some((a) => a.job_id === j.id));

  return (
    <>
      <Link to="/candidates" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Candidates</Link>
      <div className="mb-6 flex items-center gap-4 rounded-xl border bg-card p-6 shadow-xs">
        <Avatar name={candidate.full_name} className="size-16 text-lg" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-bold">{candidate.full_name}</h1>
          <p className="text-sm text-muted-foreground">Added {formatDate(candidate.created_at)}</p>
        </div>
      </div>
      {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Contact">
          <ul className="space-y-3 text-sm">
            <li className="flex items-center gap-2"><Mail className="size-4 text-muted-foreground" />{candidate.email ?? "—"}</li>
            <li className="flex items-center gap-2"><Phone className="size-4 text-muted-foreground" />{candidate.phone ?? "—"}</li>
            <li className="flex min-w-0 items-center gap-2">
              <Linkedin className="size-4 shrink-0 text-muted-foreground" />
              {candidate.linkedin_url
                ? <a href={candidate.linkedin_url} target="_blank" rel="noreferrer" className="truncate text-primary">{candidate.linkedin_url.replace(/^https?:\/\//, "")}</a>
                : "—"}
            </li>
          </ul>
        </Panel>
        <Panel title="Jobs and stages" className="lg:col-span-2">
          <div className="divide-y">
            {applications.map((a) => (
              <div key={a.id} className="grid grid-cols-[minmax(0,1fr)_10rem] items-center gap-3 py-3 first:pt-0">
                <div className="min-w-0"><p className="truncate font-medium">{jobTitle(a.job_id)}</p><p className="text-xs text-muted-foreground">Added {formatDate(a.created_at)}</p></div>
                <Select value={a.stage} onValueChange={(v) => void changeStage(a.id, v as Stage)}>
                  <SelectTrigger className="bg-card" aria-label={`Stage for ${jobTitle(a.job_id)}`}><SelectValue /></SelectTrigger>
                  <SelectContent>{STAGES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            ))}
            {applications.length === 0 && <p className="pb-3 text-sm text-muted-foreground">Not linked to any job yet.</p>}
          </div>
          {availableJobs.length > 0 && (
            <div className="mt-4 border-t pt-4">
              <Select value="" onValueChange={(v) => void addToJob(v)}>
                <SelectTrigger className="bg-card sm:w-72" aria-label="Add to job"><SelectValue placeholder="Add to another job…" /></SelectTrigger>
                <SelectContent>{availableJobs.map((j) => <SelectItem key={j.id} value={j.id}>{j.title}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
