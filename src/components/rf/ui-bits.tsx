import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Stage } from "@/lib/demo-data";
import { initials } from "@/lib/demo-data";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 grid grid-cols-1 gap-3 sm:flex sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const tones = {
  primary: "bg-accent text-accent-foreground",
  mint: "bg-stage-hired text-stage-hired-foreground",
  peach: "bg-stage-interview text-stage-interview-foreground",
  rose: "bg-stage-offer text-stage-offer-foreground",
};

export function StatCard({ label, value, hint, icon: Icon, tone = "primary" }: { label: string; value: string | number; hint?: string; icon: LucideIcon; tone?: keyof typeof tones }) {
  return (
    <div className="rounded-xl border bg-card p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-2 font-display text-3xl font-bold">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </div>
        <div className={cn("grid size-10 shrink-0 place-items-center rounded-lg", tones[tone])}>
          <Icon className="size-5" />
        </div>
      </div>
    </div>
  );
}

export const stageClass: Record<Stage, string> = {
  New: "bg-stage-new text-stage-new-foreground",
  Screening: "bg-stage-screening text-stage-screening-foreground",
  Interview: "bg-stage-interview text-stage-interview-foreground",
  Offer: "bg-stage-offer text-stage-offer-foreground",
  Hired: "bg-stage-hired text-stage-hired-foreground",
  Rejected: "bg-stage-rejected text-stage-rejected-foreground",
};

export function StageBadge({ stage }: { stage: Stage }) {
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", stageClass[stage])}>{stage}</span>;
}

const statusTone: Record<string, string> = {
  Open: stageClass.Hired, Active: stageClass.Hired,
  "On hold": stageClass.Interview, Trial: stageClass.Interview,
  Closed: "bg-muted text-muted-foreground", Draft: stageClass.New,
  Suspended: stageClass.Rejected,
};
export function StatusBadge({ status }: { status: string }) {
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", statusTone[status] ?? "bg-muted text-muted-foreground")}>{status}</span>;
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return <div className={cn("grid size-9 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground", className)}>{initials(name)}</div>;
}

export function Panel({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border bg-card shadow-xs", className)}>
      {title && (
        <div className="flex items-center justify-between gap-2 border-b px-5 py-3.5">
          <h2 className="text-sm font-semibold">{title}</h2>
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}
