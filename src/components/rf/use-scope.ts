import { candidates, CURRENT_COMPANY_ID, jobs } from "@/lib/demo-data";
import { useRole } from "./role-context";

// Mirrors the planned row-level security: customers see only their company, admins see all.
export function useScopedData() {
  const { role } = useRole();
  const own = <T extends { companyId: string }>(rows: T[]) => (role === "admin" ? rows : rows.filter((r) => r.companyId === CURRENT_COMPANY_ID));
  return { role, jobs: own(jobs), candidates: own(candidates) };
}
