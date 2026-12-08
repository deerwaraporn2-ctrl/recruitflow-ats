import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, PageHeader, StageBadge } from "@/components/rf/ui-bits";
import { useScopedData } from "@/components/rf/use-scope";
import { jobById } from "@/lib/demo-data";

export const Route = createFileRoute("/_app/candidates/")({
  head: () => ({ meta: [
    { title: "Candidates — RecruitFlow" }, { name: "description", content: "Everyone in your talent pipeline." },
    { property: "og:title", content: "Candidates — RecruitFlow" }, { property: "og:description", content: "Everyone in your talent pipeline." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: CandidatesPage,
});

function CandidatesPage() {
  const { candidates } = useScopedData();
  const [q, setQ] = useState("");
  const rows = candidates.filter((c) => (c.name + " " + c.skills.join(" ")).toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHeader title="Candidates" description={`${candidates.length} people in your talent pipeline.`} actions={<Button><Plus />Add candidate</Button>} />
      <div className="relative mb-4 sm:w-80"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or skill" className="pl-9" /></div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Candidate</TableHead><TableHead>Skills</TableHead><TableHead>Experience</TableHead><TableHead>Applied for</TableHead><TableHead>Stage</TableHead></TableRow></TableHeader>
          <TableBody>
            {rows.map((c) => {
              const a = c.applications[0];
              return (
                <TableRow key={c.id}>
                  <TableCell>
                    <Link to="/candidates/$candidateId" params={{ candidateId: c.id }} className="flex items-center gap-3">
                      <Avatar name={c.name} /><div><p className="font-medium hover:text-primary">{c.name}</p><p className="text-xs text-muted-foreground">{c.headline}</p></div>
                    </Link>
                  </TableCell>
                  <TableCell><div className="flex flex-wrap gap-1">{c.skills.slice(0, 3).map((s) => <span key={s} className="rounded-md bg-muted px-2 py-0.5 text-xs">{s}</span>)}</div></TableCell>
                  <TableCell>{c.experienceYears} yrs</TableCell>
                  <TableCell>{a ? jobById(a.jobId)?.title : "—"}{c.applications.length > 1 && <span className="text-xs text-muted-foreground"> +{c.applications.length - 1}</span>}</TableCell>
                  <TableCell>{a && <StageBadge stage={a.stage} />}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
