import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Info, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader, StatusBadge } from "@/components/rf/ui-bits";
import { useRole } from "@/components/rf/role-context";
import { formatDate, JOB_STATUSES, useRecruitData, type JobRow, type JobStatus } from "@/lib/recruit-data";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/_app/jobs")({
  head: () => ({ meta: [
    { title: "Jobs — RecruitFlow" }, { name: "description", content: "Internal recruitment records for your open roles." },
    { property: "og:title", content: "Jobs — RecruitFlow" }, { property: "og:description", content: "Internal recruitment records for your open roles." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: JobsPage,
});

/** One dialog for both creating a new job and editing an existing one. */
function JobDialog({ open, onOpenChange, job, onSaved }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  job: JobRow | null; // null = create a new job
  onSaved: () => void;
}) {
  const { targetCompanyId, companies, role } = useRole();
  const [title, setTitle] = useState(job?.title ?? "");
  const [status, setStatus] = useState<JobStatus>(job?.status ?? "Open");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const companyId = job?.company_id ?? targetCompanyId;
  const companyName = companies.find((c) => c.id === companyId)?.name;

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!companyId) return;
    setSaving(true);
    setError(null);
    const values = { title: title.trim(), status };
    const { error: saveError } = job
      ? await supabase.from("jobs").update(values).eq("id", job.id)
      : await supabase.from("jobs").insert({ ...values, company_id: companyId });
    setSaving(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    onOpenChange(false);
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>{job ? "Edit job" : "New job"}</DialogTitle></DialogHeader>
        {!companyId ? (
          <p className="text-sm text-muted-foreground">Choose a customer company in the top bar first. The job will be created for that company.</p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            {role === "admin" && companyName && <p className="text-sm text-muted-foreground">{job ? "Company" : "Creating for"}: <span className="font-medium text-foreground">{companyName}</span></p>}
            <div className="space-y-2">
              <Label htmlFor="job-title">Job title</Label>
              <Input id="job-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Frontend Developer" minLength={2} maxLength={120} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="job-status">Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as JobStatus)}>
                <SelectTrigger id="job-status" className="bg-card"><SelectValue /></SelectTrigger>
                <SelectContent>{JOB_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Saving…" : job ? "Save changes" : "Create job"}</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function JobsPage() {
  const { role, companies } = useRole();
  const { jobs, applications, loading, error, reload } = useRecruitData();
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | JobStatus>("All");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<JobRow | null>(null);
  const [deleting, setDeleting] = useState<JobRow | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const rows = jobs.filter((j) => (statusFilter === "All" || j.status === statusFilter) && j.title.toLowerCase().includes(q.toLowerCase()));
  const companyName = (id: string) => companies.find((c) => c.id === id)?.name ?? "—";
  const candidateCount = (jobId: string) => applications.filter((a) => a.job_id === jobId).length;
  const columns = role === "admin" ? 6 : 5;

  const openNew = () => { setEditing(null); setDialogOpen(true); };
  const openEdit = (job: JobRow) => { setEditing(job); setDialogOpen(true); };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteError(null);
    // Remove the job's board cards first, then the job itself. Candidates are kept.
    const { error: appsError } = await supabase.from("applications").delete().eq("job_id", deleting.id);
    const { error: jobError } = appsError ? { error: appsError } : await supabase.from("jobs").delete().eq("id", deleting.id);
    if (jobError) {
      setDeleteError(`Could not delete the job: ${jobError.message}`);
    }
    setDeleting(null);
    void reload();
  };

  return (
    <>
      <PageHeader title="Jobs" description="Roles you are recruiting for. Internal to your team." actions={<Button onClick={openNew}><Plus />New job</Button>} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative sm:w-72"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search jobs" className="pl-9" /></div>
        <div className="flex flex-wrap gap-1.5">
          {(["All", ...JOB_STATUSES] as const).map((s) => (
            <button key={s} onClick={() => setStatusFilter(s)} className={`rounded-full border px-3 py-1 text-xs font-medium ${statusFilter === s ? "border-primary bg-accent text-accent-foreground" : "bg-card text-muted-foreground"}`}>{s}</button>
          ))}
        </div>
      </div>
      {deleteError && <p role="alert" className="mb-4 text-sm text-destructive">{deleteError}</p>}
      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Job</TableHead>{role === "admin" && <TableHead>Company</TableHead>}<TableHead>Status</TableHead><TableHead>Candidates</TableHead><TableHead>Created</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
          <TableBody>
            {rows.map((j) => (
              <TableRow key={j.id}>
                <TableCell><Link to="/board" search={{ job: j.id }} className="font-medium hover:text-primary">{j.title}</Link></TableCell>
                {role === "admin" && <TableCell>{companyName(j.company_id)}</TableCell>}
                <TableCell><StatusBadge status={j.status} /></TableCell>
                <TableCell>{candidateCount(j.id)}</TableCell>
                <TableCell>{formatDate(j.created_at)}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" aria-label={`Edit ${j.title}`} onClick={() => openEdit(j)}><Pencil /></Button>
                  <Button variant="ghost" size="icon" aria-label={`Delete ${j.title}`} onClick={() => setDeleting(j)}><Trash2 className="text-destructive" /></Button>
                </TableCell>
              </TableRow>
            ))}
            {loading && <TableRow><TableCell colSpan={columns} className="py-10 text-center text-muted-foreground">Loading jobs…</TableCell></TableRow>}
            {!loading && error && <TableRow><TableCell colSpan={columns} className="py-10 text-center text-destructive">Could not load jobs: {error}</TableCell></TableRow>}
            {!loading && !error && rows.length === 0 && <TableRow><TableCell colSpan={columns} className="py-10 text-center text-muted-foreground">{jobs.length === 0 ? "No jobs yet. Create your first job." : "No jobs match your filters."}</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><Info className="size-3.5" />Click a job to open its candidates on the recruitment board.</p>

      {/* key forces fresh form values each time the dialog opens for a different job */}
      <JobDialog key={editing?.id ?? "new"} open={dialogOpen} onOpenChange={setDialogOpen} job={editing} onSaved={() => void reload()} />

      <AlertDialog open={deleting !== null} onOpenChange={(open) => { if (!open) setDeleting(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting && candidateCount(deleting.id) > 0
                ? `${candidateCount(deleting.id)} candidate card(s) for this job will be removed from the board. The candidates themselves are kept.`
                : "This job has no candidates."}{" "}This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void confirmDelete()} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete job</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
