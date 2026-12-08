import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, PageHeader, StatusBadge } from "@/components/rf/ui-bits";
import { accounts, companies, companyById, jobs } from "@/lib/demo-data";

export const Route = createFileRoute("/_app/admin/companies")({
  head: () => ({ meta: [
    { title: "Companies & accounts — RecruitFlow" }, { name: "description", content: "Manage customer companies and user accounts." },
    { property: "og:title", content: "Companies & accounts — RecruitFlow" }, { property: "og:description", content: "Manage customer companies and user accounts." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: CompaniesPage,
});

function CreateDialog({ kind }: { kind: "company" | "account" }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus />{kind === "company" ? "New company" : "New account"}</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{kind === "company" ? "Add customer company" : "Create account"}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2"><Label>{kind === "company" ? "Company name" : "Full name"}</Label><Input /></div>
          <div className="space-y-2"><Label>{kind === "company" ? "Primary contact email" : "Email"}</Label><Input type="email" /></div>
        </div>
        <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={() => setOpen(false)}>Create</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CompaniesPage() {
  const [tab, setTab] = useState("companies");
  return (
    <>
      <PageHeader title="Companies & accounts" description="Create and manage customer companies and the people who can sign in." actions={<CreateDialog kind={tab === "companies" ? "company" : "account"} />} />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList><TabsTrigger value="companies">Companies</TabsTrigger><TabsTrigger value="accounts">Accounts</TabsTrigger></TabsList>
        <TabsContent value="companies" className="mt-4 overflow-x-auto rounded-xl border bg-card">
          <Table>
            <TableHeader><TableRow><TableHead>Company</TableHead><TableHead>Type</TableHead><TableHead>Plan</TableHead><TableHead>Users</TableHead><TableHead>Jobs</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>
              {companies.map((c) => (
                <TableRow key={c.id}>
                  <TableCell><p className="font-medium">{c.name}</p><p className="text-xs text-muted-foreground">Since {c.createdAt}</p></TableCell>
                  <TableCell>{c.type}</TableCell><TableCell>{c.plan}</TableCell><TableCell>{c.users}</TableCell>
                  <TableCell>{jobs.filter((j) => j.companyId === c.id).length}</TableCell>
                  <TableCell><StatusBadge status={c.status} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>
        <TabsContent value="accounts" className="mt-4 overflow-x-auto rounded-xl border bg-card">
          <Table>
            <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Role</TableHead><TableHead>Company</TableHead><TableHead>Last active</TableHead></TableRow></TableHeader>
            <TableBody>
              {accounts.map((a) => (
                <TableRow key={a.id}>
                  <TableCell><div className="flex items-center gap-3"><Avatar name={a.name} /><div><p className="font-medium">{a.name}</p><p className="text-xs text-muted-foreground">{a.email}</p></div></div></TableCell>
                  <TableCell>{a.role}</TableCell>
                  <TableCell>{companyById(a.companyId)?.name ?? <span className="text-muted-foreground">All companies</span>}</TableCell>
                  <TableCell>{a.lastActive}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>
      </Tabs>
    </>
  );
}
