import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRole } from "@/components/rf/role-context";
import { STAGES, type Stage } from "@/lib/demo-data";

export const JOB_STATUSES = ["Open", "On hold", "Closed"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];
export type JobRow = { id: string; title: string; status: JobStatus; company_id: string; created_at: string };
export type CandidateRow = {
  id: string;
  company_id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  linkedin_url: string | null;
  created_at: string;
};
export type ApplicationRow = {
  id: string;
  company_id: string;
  job_id: string;
  candidate_id: string;
  stage: Stage;
  created_at: string;
};

export function toStage(value: unknown): Stage {
  return typeof value === "string" && (STAGES as string[]).includes(value) ? (value as Stage) : "New";
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("sv-SE");
}

/**
 * Loads jobs, candidates and applications from Supabase.
 * RLS already limits customers to their own company; for admins we additionally
 * filter by the company chosen in the top-bar switcher (none chosen = all companies).
 */
export function useRecruitData() {
  const { status, activeCompanyId } = useRole();
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [candidates, setCandidates] = useState<CandidateRow[]>([]);
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    const scoped = (table: string, columns: string) => {
      let query = supabase.from(table).select(columns);
      if (activeCompanyId) query = query.eq("company_id", activeCompanyId);
      return query.order("created_at", { ascending: false });
    };

    const [jobsResult, candidatesResult, applicationsResult] = await Promise.all([
      scoped("jobs", "id, title, status, company_id, created_at"),
      scoped("candidates", "id, company_id, full_name, email, phone, linkedin_url, created_at"),
      scoped("applications", "id, company_id, job_id, candidate_id, stage, created_at"),
    ]);

    const firstError = jobsResult.error ?? candidatesResult.error ?? applicationsResult.error;
    if (firstError) {
      setError(firstError.message);
    } else {
      setJobs((jobsResult.data ?? []) as unknown as JobRow[]);
      setCandidates((candidatesResult.data ?? []) as unknown as CandidateRow[]);
      setApplications(
        ((applicationsResult.data ?? []) as unknown as ApplicationRow[]).map((a) => ({ ...a, stage: toStage(a.stage) })),
      );
    }
    setLoading(false);
  }, [activeCompanyId]);

  useEffect(() => {
    if (status === "authenticated") void load();
  }, [status, load]);

  return { jobs, candidates, applications, setApplications, loading, error, reload: load };
}
