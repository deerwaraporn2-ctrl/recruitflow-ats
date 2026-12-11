import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Linkedin, Mail, Pencil, Phone, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

const LINKEDIN_PATTERN = /^https?:\/\/(www\.)?linkedin\.com\//i;

function EditCandidateDialog({ candidate, open, onOpenChange, onSaved }: {
  candidate: CandidateRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const [fullName, setFullName] = useState(candidate.full_name);
  const [email, setEmail] = useState(candidate.email ?? "");
  const [phone, setPhone] = useState(candidate.phone ?? "");
  const [linkedin, setLinkedin] = useState(candidate.linkedin_url ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const linkedinUrl = linkedin.trim();
    if (linkedinUrl && !LINKEDIN_PATTERN.test(linkedinUrl)) {
      setError("LinkedIn link should start with https://www.linkedin.com/");
      return;
    }
    setSaving(true);
    setError(null);
    const { error: updateError } = await supabase
      .from("candidates")
      .update({ full_name: fullName.trim(), email: email.trim() || null, phone: phone.trim() || null, linkedin_url: linkedinUrl || null })
      .eq("id", candidate.id);
    setSaving(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    onOpenChange(false);
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Edit candidate</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2"><Label htmlFor="edit-name">Full name</Label><Input id="edit-name" value={fullName} onChange={(e) => setFullName(e.target.value)} minLength={2} maxLength={120} required /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="edit-email">Email</Label><Input id="edit-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="edit-phone">Phone</Label><Input id="edit-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
          </div>
          <div className="space-y-2"><Label htmlFor="edit-linkedin">LinkedIn profile</Label><Input id="edit-linkedin" type="url" value={linkedin} onChange={(e) => setLinkedin(e.target.value)} placeholder="https://www.linkedin.com/in/…" /></div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CandidateDetail() {
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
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
      supabase.from("jobs").select("id, title, status, company_id, created_at").eq("company_id", cand.company_id).order("title"),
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

  const deleteCandidate = async () => {
    if (!candidate) return;
    // Remove the candidate's board cards first, then the candidate.
    const { error: appsError } = await supabase.from("applications").delete().eq("candidate_id", candidate.id);
    const { error: deleteError } = appsError ? { error: appsError } : await supabase.from("candidates").delete().eq("id", candidate.id);
    setDeleteOpen(false);
    if (deleteError) {
      setError(`Could not delete the candidate: ${deleteError.message}`);
      void load();
      return;
    }
    void navigate({ to: "/candidates" });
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
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" onClick={() => setEditOpen(true)}><Pencil />Edit</Button>
          <Button variant="outline" onClick={() => setDeleteOpen(true)} className="text-destructive"><Trash2 />Delete</Button>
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
      <EditCandidateDialog key={candidate.id + candidate.full_name + (candidate.email ?? "") + (candidate.phone ?? "") + (candidate.linkedin_url ?? "")} candidate={candidate} open={editOpen} onOpenChange={setEditOpen} onSaved={() => void load()} />
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {candidate.full_name}?</AlertDialogTitle>
            <AlertDialogDescription>
              The candidate and {applications.length === 1 ? "their card" : `all ${applications.length} cards`} on the recruitment board will be removed. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void deleteCandidate()} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete candidate</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
