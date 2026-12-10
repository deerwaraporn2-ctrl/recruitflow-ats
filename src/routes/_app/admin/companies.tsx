import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, PageHeader, StatusBadge } from "@/components/rf/ui-bits";
import { type Account } from "@/lib/demo-data";
import { formatDate } from "@/lib/recruit-data";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/_app/admin/companies")({
  head: () => ({ meta: [
    { title: "Companies & accounts — RecruitFlow" }, { name: "description", content: "Manage customer companies and user accounts." },
    { property: "og:title", content: "Companies & accounts — RecruitFlow" }, { property: "og:description", content: "Manage customer companies and user accounts." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: CompaniesPage,
});

type CompanyOption = { id: string; name: string };
type CompanyRow = {
  id: string;
  name: string;
  primary_contact_email?: string | null;
  type?: string | null;
  plan?: string | null;
  status?: string | null;
  users?: number | null;
  created_at?: string | null;
  createdAt?: string | null;
};

function CreateDialog({ kind, onAccountCreated, onCompanyCreated }: {
  kind: "company" | "account";
  onAccountCreated: (account: Account) => void;
  onCompanyCreated: (company: CompanyRow) => void;
}) {
  const [open, setOpen] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [creatingCompany, setCreatingCompany] = useState(false);
  const [companyError, setCompanyError] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accountRole, setAccountRole] = useState<"platform_admin" | "customer">("customer");
  const [companyId, setCompanyId] = useState("");
  const [companyOptions, setCompanyOptions] = useState<CompanyOption[]>([]);
  const [loadingCompanies, setLoadingCompanies] = useState(false);
  const [companyLoadError, setCompanyLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!open || kind !== "account") return;
    let active = true;
    setLoadingCompanies(true);
    setCompanyLoadError(null);
    void supabase.from("companies").select("id, name").order("name").then(({ data, error: queryError }) => {
      if (!active) return;
      if (queryError) {
        setCompanyLoadError(queryError.message);
      } else {
        setCompanyOptions(data ?? []);
      }
      setLoadingCompanies(false);
    });
    return () => { active = false; };
  }, [kind, open]);

  const createAccount = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    try {
      const { data, error: invokeError } = await supabase.functions.invoke("admin-create-user", {
        body: {
          fullName: fullName.trim(),
          email: email.trim(),
          role: accountRole,
          companyId: accountRole === "customer" ? companyId : null,
          password,
        },
      });

      if (invokeError) {
        // The real message from the Edge Function is in the response body, not in invokeError.message.
        let message = invokeError.message;
        const context = (invokeError as { context?: Response }).context;
        if (context && typeof context.json === "function") {
          try {
            const body = await context.json();
            if (body?.error) message = body.error;
          } catch { /* keep the generic message */ }
        }
        throw new Error(message);
      }
      if (!data?.account) throw new Error("Account was created, but the response was incomplete.");

      onAccountCreated({ ...(data.account as Account), lastActive: formatDate(new Date().toISOString()) });
      setSuccess(`Account created. ${email.trim()} can now log in with the temporary password.`);
      setPassword("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to create account. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const createCompany = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCompanyError(null);
    setCreatingCompany(true);

    try {
      const { data, error: insertError } = await supabase
        .from("companies")
        .insert({ name: companyName.trim(), primary_contact_email: contactEmail.trim() })
        .select("*")
        .single();

      if (insertError) throw insertError;
      if (!data) throw new Error("The company was created, but no row was returned.");

      onCompanyCreated(data as CompanyRow);
      setCompanyName("");
      setContactEmail("");
      setOpen(false);
    } catch (cause) {
      setCompanyError(cause instanceof Error ? cause.message : "Unable to create the company. Please try again.");
    } finally {
      setCreatingCompany(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => {
      setOpen(nextOpen);
      if (!nextOpen) { setError(null); setSuccess(null); setCompanyError(null); }
    }}>
      <DialogTrigger asChild><Button><Plus />{kind === "company" ? "New company" : "New account"}</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{kind === "company" ? "Add customer company" : "Create account"}</DialogTitle></DialogHeader>
        {kind === "company" ? (
          <form onSubmit={createCompany} className="space-y-4">
            <div className="space-y-4">
              <div className="space-y-2"><Label htmlFor="company-name">Company name</Label><Input id="company-name" value={companyName} onChange={(event) => setCompanyName(event.target.value)} required /></div>
              <div className="space-y-2"><Label htmlFor="company-contact-email">Primary contact email</Label><Input id="company-contact-email" type="email" value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} required /></div>
            </div>
            {companyError && <p role="alert" className="text-sm text-destructive">{companyError}</p>}
            <DialogFooter><Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={creatingCompany}>{creatingCompany ? "Creating…" : "Create"}</Button></DialogFooter>
          </form>
        ) : (
          <form onSubmit={createAccount} className="space-y-4">
            <div className="space-y-2"><Label htmlFor="account-name">Full name</Label><Input id="account-name" value={fullName} onChange={(event) => setFullName(event.target.value)} required /></div>
            <div className="space-y-2"><Label htmlFor="account-email">Email</Label><Input id="account-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
            <div className="space-y-2"><Label htmlFor="account-password">Temporary password</Label><Input id="account-password" type="text" autoComplete="new-password" minLength={8} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} required /><p className="text-xs text-muted-foreground">At least 8 characters. Share it with the new user.</p></div>
            <div className="space-y-2">
              <Label htmlFor="account-role">Role</Label>
              <Select value={accountRole} onValueChange={(value) => { setAccountRole(value as "platform_admin" | "customer"); setCompanyId(""); }}>
                <SelectTrigger id="account-role" className="bg-card"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="platform_admin">Platform admin</SelectItem>
                  <SelectItem value="customer">Customer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {accountRole === "customer" && (
              <div className="space-y-2">
                <Label htmlFor="account-company">Company</Label>
                <Select value={companyId} onValueChange={setCompanyId}>
                  <SelectTrigger id="account-company" className="bg-card" disabled={loadingCompanies || companyOptions.length === 0}>
                    <SelectValue placeholder={loadingCompanies ? "Loading companies…" : "Select a company"} />
                  </SelectTrigger>
                  <SelectContent>
                    {companyOptions.map((company) => <SelectItem key={company.id} value={company.id}>{company.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                {companyLoadError && <p role="alert" className="text-sm text-destructive">Could not load companies: {companyLoadError}</p>}
              </div>
            )}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            {success && <p role="status" className="text-sm text-primary">{success}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>{success ? "Done" : "Cancel"}</Button>
              <Button type="submit" disabled={submitting || !!success || loadingCompanies || !!companyLoadError || (accountRole === "customer" && (!companyId || companyOptions.length === 0))}>
                {submitting ? "Creating…" : "Create account"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function CompaniesPage() {
  const [tab, setTab] = useState("companies");
  const [accountRows, setAccountRows] = useState<Account[]>([]);
  const [accountsError, setAccountsError] = useState<string | null>(null);
  const [companyRows, setCompanyRows] = useState<CompanyRow[]>([]);
  const [jobCounts, setJobCounts] = useState<Record<string, number>>({});
  const [companiesLoading, setCompaniesLoading] = useState(true);
  const [companiesError, setCompaniesError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadCompanies = async () => {
      setCompaniesLoading(true);
      const [companiesResult, jobsResult] = await Promise.all([
        supabase.from("companies").select("*"),
        supabase.from("jobs").select("company_id"),
      ]);
      if (!active) return;

      if (companiesResult.error) {
        setCompaniesError(companiesResult.error.message);
        setCompanyRows([]);
      } else {
        setCompaniesError(null);
        setCompanyRows((companiesResult.data ?? []) as CompanyRow[]);
      }

      if (!jobsResult.error) {
        const counts = (jobsResult.data ?? []).reduce<Record<string, number>>((acc, job) => {
          acc[job.company_id] = (acc[job.company_id] ?? 0) + 1;
          return acc;
        }, {});
        setJobCounts(counts);
      }
      setCompaniesLoading(false);
    };

    const loadAccounts = async () => {
      // Real user accounts from public.profiles (platform admins can read all rows via RLS).
      const { data, error: profilesError } = await supabase
        .from("profiles")
        .select("id, full_name, email, role, company_id, created_at")
        .order("created_at", { ascending: false });
      if (!active) return;
      if (profilesError) {
        setAccountsError(profilesError.message);
        return;
      }
      setAccountsError(null);
      setAccountRows((data ?? []).map((p) => ({
        id: p.id as string,
        name: p.full_name as string,
        email: p.email as string,
        role: p.role === "platform_admin" ? "Platform Admin" : "Customer Admin",
        companyId: (p.company_id as string | null) ?? null,
        lastActive: formatDate(p.created_at as string),
      })));
    };

    void loadCompanies();
    void loadAccounts();
    return () => { active = false; };
  }, []);

  const addCompany = (company: CompanyRow) => {
    setCompanyRows((rows) => [company, ...rows.filter((row) => row.id !== company.id)]);
  };

  return (
    <>
      <PageHeader title="Companies & accounts" description="Create and manage customer companies and the people who can sign in." actions={<CreateDialog kind={tab === "companies" ? "company" : "account"} onAccountCreated={(account) => setAccountRows((rows) => [account, ...rows])} onCompanyCreated={addCompany} />} />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList><TabsTrigger value="companies">Companies</TabsTrigger><TabsTrigger value="accounts">Accounts</TabsTrigger></TabsList>
        <TabsContent value="companies" className="mt-4 overflow-x-auto rounded-xl border bg-card">
          <Table>
            <TableHeader><TableRow><TableHead>Company</TableHead><TableHead>Type</TableHead><TableHead>Plan</TableHead><TableHead>Users</TableHead><TableHead>Jobs</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>
              {companyRows.map((c) => (
                <TableRow key={c.id}>
                  <TableCell><p className="font-medium">{c.name}</p><p className="text-xs text-muted-foreground">{c.primary_contact_email ?? `Since ${c.created_at ?? c.createdAt ?? "—"}`}</p></TableCell>
                  <TableCell>{c.type ?? "—"}</TableCell><TableCell>{c.plan ?? "—"}</TableCell><TableCell>{c.users ?? "—"}</TableCell>
                  <TableCell>{jobCounts[c.id] ?? 0}</TableCell>
                  <TableCell>{c.status ? <StatusBadge status={c.status} /> : "—"}</TableCell>
                </TableRow>
              ))}
              {companiesLoading && <TableRow><TableCell colSpan={6} className="py-10 text-center text-muted-foreground">Loading companies…</TableCell></TableRow>}
              {!companiesLoading && companiesError && <TableRow><TableCell colSpan={6} className="py-10 text-center text-destructive">Could not load companies: {companiesError}</TableCell></TableRow>}
              {!companiesLoading && !companiesError && companyRows.length === 0 && <TableRow><TableCell colSpan={6} className="py-10 text-center text-muted-foreground">No companies yet.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </TabsContent>
        <TabsContent value="accounts" className="mt-4 overflow-x-auto rounded-xl border bg-card">
          <Table>
            <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Role</TableHead><TableHead>Company</TableHead><TableHead>Created</TableHead></TableRow></TableHeader>
            <TableBody>
              {accountRows.map((a) => (
                <TableRow key={a.id}>
                  <TableCell><div className="flex items-center gap-3"><Avatar name={a.name} /><div><p className="font-medium">{a.name}</p><p className="text-xs text-muted-foreground">{a.email}</p></div></div></TableCell>
                  <TableCell>{a.role}</TableCell>
                  <TableCell>{companyRows.find((company) => company.id === a.companyId)?.name ?? <span className="text-muted-foreground">{a.companyId ? "—" : "All companies"}</span>}</TableCell>
                  <TableCell>{a.lastActive}</TableCell>
                </TableRow>
              ))}
              {accountsError && <TableRow><TableCell colSpan={4} className="py-10 text-center text-destructive">Could not load accounts: {accountsError}</TableCell></TableRow>}
            </TableBody>
          </Table>
        </TabsContent>
      </Tabs>
    </>
  );
}
