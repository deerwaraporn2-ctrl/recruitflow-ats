import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Info, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/rf/ui-bits";
import { useRole } from "@/components/rf/role-context";
import { formatDate, useRecruitData } from "@/lib/recruit-data";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/_app/jobs")({
  head: () => ({ meta: [
    { title: "Jobs — RecruitFlow" }, { name: "description", content: "Internal recruitment records for your open roles." },
    { property: "og:title", content: "Jobs — RecruitFlow" }, { property: "og:description", content: "Internal recruitment records for your open roles." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: JobsPage,
});

function NewJobDialog({ onCreated }: { onCreated: () => void }) {
  const { targetCompanyId, companies, role } = useRole();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const companyName = companies.find((c) => c.id === targetCompanyId)?.name;

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!targetCompanyId) return;
    setSaving(true);
    setError(null);
    const { error: insertError } = await supabase.from("jobs").insert({ title: title.trim(), company_id: targetCompanyId });
    setSaving(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setTitle("");
    setOpen(false);
    onCreated();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) setError(null); }}>
      <DialogTrigger asChild><Button><Plus />New job</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>New job</DialogTitle></DialogHeader>
        {!targetCompanyId ? (
          <p className="text-sm text-muted-foreground">Choose a customer company in the top bar first. The job will be created for that company.</p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            {role === "admin" && companyName && <p className="text-sm text-muted-foreground">Creating for <span className="font-medium text-foreground">{companyName}</span></p>}
            <div className="space-y-2">
              <Label htmlFor="job-title">Job title</Label>
              <Input id="job-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Frontend Developer" minLength={2} maxLength={120} required />
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Creating…" : "Create job"}</Button>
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
  const rows = jobs.filter((j) => j.title.toLowerCase().includes(q.toLowerCase()));
  const companyName = (id: string) => companies.find((c) => c.id === id)?.name ?? "—";
  const columns = role === "admin" ? 4 : 3;

  return (
    <>
      <PageHeader title="Jobs" description="Roles you are recruiting for. Internal to your team." actions={<NewJobDialog onCreated={() => void reload()} />} />
      <div className="relative mb-4 sm:w-72"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search jobs" className="pl-9" /></div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Job</TableHead>{role === "admin" && <TableHead>Company</TableHead>}<TableHead>Candidates</TableHead><TableHead>Created</TableHead></TableRow></TableHeader>
          <TableBody>
            {rows.map((j) => (
              <TableRow key={j.id}>
                <TableCell><Link to="/board" search={{ job: j.id }} className="font-medium hover:text-primary">{j.title}</Link></TableCell>
                {role === "admin" && <TableCell>{companyName(j.company_id)}</TableCell>}
                <TableCell>{applications.filter((a) => a.job_id === j.id).length}</TableCell>
                <TableCell>{formatDate(j.created_at)}</TableCell>
              </TableRow>
            ))}
            {loading && <TableRow><TableCell colSpan={columns} className="py-10 text-center text-muted-foreground">Loading jobs…</TableCell></TableRow>}
            {!loading && error && <TableRow><TableCell colSpan={columns} className="py-10 text-center text-destructive">Could not load jobs: {error}</TableCell></TableRow>}
            {!loading && !error && rows.length === 0 && <TableRow><TableCell colSpan={columns} className="py-10 text-center text-muted-foreground">{jobs.length === 0 ? "No jobs yet. Create your first job." : "No jobs match your search."}</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><Info className="size-3.5" />Click a job to open its candidates on the recruitment board.</p>
    </>
  );
}
