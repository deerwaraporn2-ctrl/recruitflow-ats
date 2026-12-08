import { createContext, useContext, useState, type ReactNode } from "react";

// Demo-only role switch. Replace with the signed-in user's role from Supabase.
export type Role = "admin" | "customer";
const RoleContext = createContext<{ role: Role; setRole: (r: Role) => void }>({ role: "admin", setRole: () => {} });

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role>("admin");
  return <RoleContext.Provider value={{ role, setRole }}>{children}</RoleContext.Provider>;
}
export const useRole = () => useContext(RoleContext);
