import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Linkedin, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, PageHeader, StageBadge } from "@/components/rf/ui-bits";
import { useRole } from "@/components/rf/role-context";
import { useRecruitData, type JobRow } from "@/lib/recruit-data";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/_app/candidates/")({
  head: () => ({ meta: [
    { title: "Candidates — RecruitFlow" }, { name: "description", content: "Everyone in your talent pipeline." },
    { property: "og:title", content: "Candidates — RecruitFlow" }, { property: "og:description", content: "Everyone in your talent pipeline." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: CandidatesPage,
});

const NO_JOB = "none";

function AddCandidateDialog({ jobs, onCreated }: { jobs: JobRow[]; onCreated: () => void }) {
  const { targetCompanyId, companies, role } = useRole();
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [jobId, setJobId] = useState(NO_JOB);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Closed jobs are not offered for new candidates.
  const companyJobs = jobs.filter((j) => j.company_id === targetCompanyId && j.status !== "Closed");
  const companyName = companies.find((c) => c.id === targetCompanyId)?.name;

  const reset = () => { setFullName(""); setEmail(""); setPhone(""); setLinkedin(""); setJobId(NO_JOB); setError(null); };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!targetCompanyId) return;
    const linkedinUrl = linkedin.trim();
    if (linkedinUrl && !/^https?:\/\/(www\.)?linkedin\.com\//i.test(linkedinUrl)) {
      setError("LinkedIn link should start with https://www.linkedin.com/");
      return;
    }
    setSaving(true);
    setError(null);

    const { data: candidate, error: candidateError } = await supabase
      .from("candidates")
      .insert({
        company_id: targetCompanyId,
        full_name: fullName.trim(),
        email: email.trim() || null,
        phone: phone.trim() || null,
        linkedin_url: linkedinUrl || null,
      })
      .select("id")
      .single();

    if (candidateError || !candidate) {
      setSaving(false);
      setError(candidateError?.message ?? "Could not save the candidate.");
      return;
    }

    if (jobId !== NO_JOB) {
      const { error: applicationError } = await supabase
        .from("applications")
        .insert({ company_id: targetCompanyId, job_id: jobId, candidate_id: candidate.id, stage: "New" });
      if (applicationError) {
        setSaving(false);
        setError(`Candidate saved, but could not be added to the job: ${applicationError.message}`);
        onCreated();
        return;
      }
    }

    setSaving(false);
    reset();
    setOpen(false);
    onCreated();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) setError(null); }}>
      <DialogTrigger asChild><Button><Plus />Add candidate</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add candidate</DialogTitle></DialogHeader>
        {!targetCompanyId ? (
          <p className="text-sm text-muted-foreground">Choose a customer company in the top bar first. The candidate will be added to that company.</p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            {role === "admin" && companyName && <p className="text-sm text-muted-foreground">Adding to <span className="font-medium text-foreground">{companyName}</span></p>}
            <div className="space-y-2"><Label htmlFor="cand-name">Full name</Label><Input id="cand-name" value={fullName} onChange={(e) => setFullName(e.target.value)} minLength={2} maxLength={120} required /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="cand-email">Email</Label><Input id="cand-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
              <div className="space-y-2"><Label htmlFor="cand-phone">Phone</Label><Input id="cand-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
            </div>
            <div className="space-y-2"><Label htmlFor="cand-linkedin">LinkedIn profile</Label><Input id="cand-linkedin" type="url" value={linkedin} onChange={(e) => setLinkedin(e.target.value)} placeholder="https://www.linkedin.com/in/…" /></div>
            <div className="space-y-2">
              <Label htmlFor="cand-job">Job</Label>
              <Select value={jobId} onValueChange={setJobId}>
                <SelectTrigger id="cand-job" className="bg-card"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_JOB}>Not linked to a job yet</SelectItem>
                  {companyJobs.map((j) => <SelectItem key={j.id} value={j.id}>{j.title}</SelectItem>)}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Linked candidates start in the “New” column on the board.</p>
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Add candidate"}</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function CandidatesPage() {
  const { jobs, candidates, applications, loading, error, reload } = useRecruitData();
  const [q, setQ] = useState("");
  const rows = candidates.filter((c) => (c.full_name + " " + (c.email ?? "")).toLowerCase().includes(q.toLowerCase()));
  const jobTitle = (id: string) => jobs.find((j) => j.id === id)?.title ?? "—";

  return (
    <>
      <PageHeader title="Candidates" description={`${candidates.length} people in your talent pipeline.`} actions={<AddCandidateDialog jobs={jobs} onCreated={() => void reload()} />} />
      <div className="relative mb-4 sm:w-80"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or email" className="pl-9" /></div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Candidate</TableHead><TableHead>LinkedIn</TableHead><TableHead>Applied for</TableHead><TableHead>Stage</TableHead></TableRow></TableHeader>
          <TableBody>
            {rows.map((c) => {
              const apps = applications.filter((a) => a.candidate_id === c.id);
              const first = apps[0];
              return (
                <TableRow key={c.id}>
                  <TableCell>
                    <Link to="/candidates/$candidateId" params={{ candidateId: c.id }} className="flex items-center gap-3">
                      <Avatar name={c.full_name} /><div><p className="font-medium hover:text-primary">{c.full_name}</p><p className="text-xs text-muted-foreground">{c.email ?? "No email"}</p></div>
                    </Link>
                  </TableCell>
                  <TableCell>{c.linkedin_url ? <a href={c.linkedin_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary"><Linkedin className="size-4" />Profile</a> : <span className="text-muted-foreground">—</span>}</TableCell>
                  <TableCell>{first ? jobTitle(first.job_id) : "—"}{apps.length > 1 && <span className="text-xs text-muted-foreground"> +{apps.length - 1}</span>}</TableCell>
                  <TableCell>{first && <StageBadge stage={first.stage} />}</TableCell>
                </TableRow>
              );
            })}
            {loading && <TableRow><TableCell colSpan={4} className="py-10 text-center text-muted-foreground">Loading candidates…</TableCell></TableRow>}
            {!loading && error && <TableRow><TableCell colSpan={4} className="py-10 text-center text-destructive">Could not load candidates: {error}</TableCell></TableRow>}
            {!loading && !error && rows.length === 0 && <TableRow><TableCell colSpan={4} className="py-10 text-center text-muted-foreground">{candidates.length === 0 ? "No candidates yet. Add your first candidate." : "No candidates match your search."}</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
