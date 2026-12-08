import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Info, MapPin, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader, StatusBadge } from "@/components/rf/ui-bits";
import { useScopedData } from "@/components/rf/use-scope";
import { companyById } from "@/lib/demo-data";

export const Route = createFileRoute("/_app/jobs")({
  head: () => ({ meta: [
    { title: "Jobs — RecruitFlow" }, { name: "description", content: "Internal recruitment records for your open roles." },
    { property: "og:title", content: "Jobs — RecruitFlow" }, { property: "og:description", content: "Internal recruitment records for your open roles." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: JobsPage,
});

function JobsPage() {
  const { jobs, candidates, role } = useScopedData();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("All");
  const rows = jobs.filter((j) => (status === "All" || j.status === status) && j.title.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHeader title="Jobs" description="Internal recruitment records — never published to external job boards." actions={<Button><Plus />New job</Button>} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative sm:w-72"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search jobs" className="pl-9" /></div>
        <div className="flex flex-wrap gap-1.5">
          {["All", "Open", "On hold", "Draft", "Closed"].map((s) => (
            <button key={s} onClick={() => setStatus(s)} className={`rounded-full border px-3 py-1 text-xs font-medium ${status === s ? "border-primary bg-accent text-accent-foreground" : "bg-card text-muted-foreground"}`}>{s}</button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Job</TableHead>{role === "admin" && <TableHead>Company</TableHead>}<TableHead>Location</TableHead><TableHead>Type</TableHead><TableHead>Candidates</TableHead><TableHead>Hiring manager</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
          <TableBody>
            {rows.map((j) => (
              <TableRow key={j.id}>
                <TableCell><p className="font-medium">{j.title}</p><p className="text-xs text-muted-foreground">{j.department} · opened {j.openedAt}</p></TableCell>
                {role === "admin" && <TableCell>{companyById(j.companyId)?.name}</TableCell>}
                <TableCell><span className="inline-flex items-center gap-1"><MapPin className="size-3.5 text-muted-foreground" />{j.location}</span></TableCell>
                <TableCell>{j.type}</TableCell>
                <TableCell>{candidates.filter((c) => c.applications.some((a) => a.jobId === j.id)).length}</TableCell>
                <TableCell>{j.hiringManager}</TableCell>
                <TableCell><StatusBadge status={j.status} /></TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && <TableRow><TableCell colSpan={7} className="py-10 text-center text-muted-foreground">No jobs match your filters.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><Info className="size-3.5" />Jobs stay internal to your team.</p>
    </>
  );
}
