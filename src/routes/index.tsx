import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sign in — RecruitFlow" },
      { name: "description", content: "Sign in to RecruitFlow, the internal applicant tracking system for recruitment teams." },
      { property: "og:title", content: "Sign in — RecruitFlow" },
      { property: "og:description", content: "Internal applicant tracking for recruitment agencies and HR teams." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("waraporn@recruitflow.io");
  // Prototype only: no real authentication yet.
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate({ to: email.endsWith("@recruitflow.io") ? "/admin" : "/dashboard" });
  };

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <div className="mb-10 flex items-center gap-2">
            <div className="grid size-9 place-items-center rounded-lg bg-primary font-display font-bold text-primary-foreground">R</div>
            <span className="font-display text-lg font-bold">RecruitFlow</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Welcome back</h1>
          <p className="mt-2 text-sm text-muted-foreground">Sign in to manage your jobs and candidates.</p>
          <form onSubmit={submit} className="mt-8 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Work email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between"><Label htmlFor="password">Password</Label><span className="text-xs text-primary">Forgot password?</span></div>
              <Input id="password" type="password" defaultValue="demo-password" required />
            </div>
            <Button type="submit" className="w-full">Sign in</Button>
          </form>
          <p className="mt-6 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
            Demo: an <b>@recruitflow.io</b> email opens the Platform Admin view; any other email opens the customer view.
          </p>
        </div>
      </div>
      <div className="hidden flex-col justify-center gap-8 border-l bg-secondary p-16 lg:flex">
        <h2 className="max-w-md text-3xl font-bold leading-tight">One calm place for every hire, from first CV to signed offer.</h2>
        <ul className="space-y-3 text-sm text-secondary-foreground">
          {["Private workspace for each company", "Visual pipeline from New to Hired", "Candidate profiles with CVs and history"].map((t) => (
            <li key={t} className="flex items-center gap-2"><CheckCircle2 className="size-4 text-primary" />{t}</li>
          ))}
        </ul>
        <div className="grid max-w-md grid-cols-3 gap-3">
          {[["New", "bg-stage-new text-stage-new-foreground", 12], ["Interview", "bg-stage-interview text-stage-interview-foreground", 7], ["Hired", "bg-stage-hired text-stage-hired-foreground", 3]].map(([l, c, n]) => (
            <div key={l as string} className={`rounded-xl p-4 ${c}`}><p className="text-xs">{l}</p><p className="font-display text-2xl font-bold">{n}</p></div>
          ))}
        </div>
      </div>
    </div>
  );
}
