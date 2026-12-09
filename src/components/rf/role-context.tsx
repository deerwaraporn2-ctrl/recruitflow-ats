import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

export type Role = "admin" | "customer";
export type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "profile_error";

type RoleContextValue = {
  role: Role | null;
  user: User | null;
  status: AuthStatus;
  profileError: string | null;
};

const RoleContext = createContext<RoleContextValue>({
  role: null,
  user: null,
  status: "loading",
  profileError: null,
});

function roleFromProfile(value: unknown): Role | null {
  if (value === "platform_admin") return "admin";
  if (value === "customer") return "customer";
  return null;
}

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [profileError, setProfileError] = useState<string | null>(null);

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
        .select("role")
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

  return <RoleContext.Provider value={{ role, user, status, profileError }}>{children}</RoleContext.Provider>;
}

export const useRole = () => useContext(RoleContext);
