import { Outlet, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Bell, Search } from "lucide-react";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/rf/app-sidebar";
import { RoleProvider, useRole, type Role } from "@/components/rf/role-context";
import { Avatar } from "@/components/rf/ui-bits";
import { companyById, CURRENT_COMPANY_ID } from "@/lib/demo-data";

export const Route = createFileRoute("/_app")({
  component: AppLayout,
});

function AppLayout() {
  return (
    <RoleProvider>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset className="min-w-0 bg-background">
          <TopBar />
          <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
            <Outlet />
          </main>
        </SidebarInset>
      </SidebarProvider>
    </RoleProvider>
  );
}

function TopBar() {
  const { role, setRole } = useRole();
  const navigate = useNavigate();
  const switchTo = (r: Role) => {
    setRole(r);
    navigate({ to: r === "admin" ? "/admin" : "/dashboard" });
  };
  const userName = role === "admin" ? "Waraporn Suwansukho" : "Emma Lindqvist";
  const subtitle = role === "admin" ? "Platform Admin" : companyById(CURRENT_COMPANY_ID)?.name ?? "";

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b bg-card/80 px-4 backdrop-blur sm:px-6">
      <SidebarTrigger />
      <div className="relative hidden max-w-sm flex-1 md:block">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input placeholder="Search jobs, candidates…" className="h-9 w-full rounded-lg border bg-background pl-9 pr-3 text-sm outline-hidden focus:ring-2 focus:ring-ring/30" />
      </div>
      <div className="ml-auto flex items-center gap-3">
        <div className="flex rounded-lg border bg-muted p-0.5 text-xs" title="Demo only: preview each role">
          {(["admin", "customer"] as const).map((r) => (
            <button key={r} onClick={() => switchTo(r)} className={`rounded-md px-2.5 py-1 font-medium transition ${role === r ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"}`}>
              {r === "admin" ? "Admin view" : "Customer view"}
            </button>
          ))}
        </div>
        <button className="hidden size-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted sm:grid" aria-label="Notifications"><Bell className="size-4" /></button>
        <div className="hidden items-center gap-2 lg:flex">
          <Avatar name={userName} className="size-8" />
          <div className="leading-tight">
            <p className="text-sm font-medium">{userName}</p>
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
