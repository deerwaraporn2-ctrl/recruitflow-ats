import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

export type Role = "admin" | "customer";
export type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "profile_error";
export type CompanyOption = { id: string; name: string };

type RoleContextValue = {
  role: Role | null;
  user: User | null;
  status: AuthStatus;
  profileError: string | null;
  /** The company of a customer user (null for platform admins). */
  companyId: string | null;
  /** Admins only: the customer company the admin is currently working for (null = all companies). */
  activeCompanyId: string | null;
  setActiveCompanyId: (id: string | null) => void;
  /** Company that new jobs/candidates are created for: the customer's own, or the admin's selected one. */
  targetCompanyId: string | null;
  /** Admins only: all customer companies, for the company switcher. */
  companies: CompanyOption[];
};

const RoleContext = createContext<RoleContextValue>({
  role: null,
  user: null,
  status: "loading",
  profileError: null,
  companyId: null,
  activeCompanyId: null,
  setActiveCompanyId: () => {},
  targetCompanyId: null,
  companies: [],
});

const ACTIVE_COMPANY_KEY = "rf-active-company";

function roleFromProfile(value: unknown): Role | null {
  if (value === "platform_admin") return "admin";
  if (value === "customer") return "customer";
  return null;
}

function readStoredCompany(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_COMPANY_KEY);
  } catch {
    return null;
  }
}

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [profileError, setProfileError] = useState<string | null>(null);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [adminCompanyId, setAdminCompanyId] = useState<string | null>(null);
  const [companies, setCompanies] = useState<CompanyOption[]>([]);

  useEffect(() => {
    let active = true;
    let requestId = 0;
    let authEventVersion = 0;

    const loadSession = async (session: Session | null) => {
      const currentRequest = ++requestId;
      if (!active) return;

      if (!session) {
        setRole(null);
        setUser(null);
        setCompanyId(null);
        setCompanies([]);
        setProfileError(null);
        setStatus("unauthenticated");
        return;
      }

      setStatus("loading");
      setRole(null);
      setUser(session.user);
      setProfileError(null);

      const { data: profile, error } = await supabase
        .from("profiles")
        .select("role, company_id")
        .eq("id", session.user.id)
        .maybeSingle();

      if (!active || currentRequest !== requestId) return;

      if (error) {
        setProfileError(error.message);
        setStatus("profile_error");
        return;
      }

      if (!profile) {
        setProfileError("Your account profile was not found.");
        setStatus("profile_error");
        return;
      }

      const nextRole = roleFromProfile(profile.role);
      if (!nextRole) {
        setProfileError("Your account has an unsupported role.");
        setStatus("profile_error");
        return;
      }

      if (nextRole === "admin") {
        // Admins can see every company (RLS: is_platform_admin()), used by the company switcher.
        const { data: companyRows } = await supabase.from("companies").select("id, name").order("name");
        if (!active || currentRequest !== requestId) return;
        const list = (companyRows ?? []) as CompanyOption[];
        setCompanies(list);
        const stored = readStoredCompany();
        setAdminCompanyId(stored && list.some((c) => c.id === stored) ? stored : null);
        setCompanyId(null);
      } else {
        setCompanies([]);
        setCompanyId((profile.company_id as string | null) ?? null);
      }

      setRole(nextRole);
      setStatus("authenticated");
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      authEventVersion += 1;
      // Defer the profile query until after Supabase finishes its auth callback.
      void Promise.resolve().then(() => loadSession(session));
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active || authEventVersion > 0) return;
      if (error) {
        setProfileError(error.message);
        setStatus("profile_error");
        return;
      }
      void loadSession(data.session);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const setActiveCompanyId = useCallback((id: string | null) => {
    setAdminCompanyId(id);
    try {
      if (id) window.localStorage.setItem(ACTIVE_COMPANY_KEY, id);
      else window.localStorage.removeItem(ACTIVE_COMPANY_KEY);
    } catch {
      /* storage unavailable: selection just isn't remembered */
    }
  }, []);

  const activeCompanyId = role === "admin" ? adminCompanyId : companyId;
  const targetCompanyId = role === "admin" ? adminCompanyId : companyId;

  return (
    <RoleContext.Provider
      value={{ role, user, status, profileError, companyId, activeCompanyId, setActiveCompanyId, targetCompanyId, companies }}
    >
      {children}
    </RoleContext.Provider>
  );
}

export const useRole = () => useContext(RoleContext);
