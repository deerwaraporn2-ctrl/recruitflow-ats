import { Outlet, createFileRoute, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { Bell } from "lucide-react";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/rf/app-sidebar";
import { RoleProvider, useRole } from "@/components/rf/role-context";
import { Avatar } from "@/components/rf/ui-bits";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_app")({
  component: AppLayout,
});

function AppLayout() {
  return (
    <RoleProvider>
      <ProtectedApp />
    </RoleProvider>
  );
}

function ProtectedApp() {
  const { role, status, profileError, user } = useRole();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  useEffect(() => {
    if (status === "unauthenticated") {
      void navigate({ to: "/", replace: true });
    } else if (status === "authenticated" && role === "customer" && pathname.startsWith("/admin")) {
      void navigate({ to: "/dashboard", replace: true });
    }
  }, [navigate, pathname, role, status]);

  if (status === "loading") {
    return <div className="grid min-h-screen place-items-center text-sm text-muted-foreground">Loading your workspace…</div>;
  }

  if (status === "unauthenticated") return null;

  if (status === "profile_error" || !role) {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div className="max-w-md space-y-3">
          <p className="font-medium">Unable to load your account profile.</p>
          <p className="text-sm text-muted-foreground">{profileError ?? "Please contact your administrator."}</p>
          <button className="text-sm text-primary underline" onClick={() => void navigate({ to: "/", replace: true })}>Return to sign in</button>
        </div>
      </div>
    );
  }

  if (role === "customer" && pathname.startsWith("/admin")) return null;

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0 bg-background">
        <TopBar />
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

function TopBar() {
  const { role, user, companies, activeCompanyId, setActiveCompanyId } = useRole();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const showCompanySwitcher = role === "admin" && !pathname.startsWith("/admin");
  const metadataName = user?.user_metadata?.["full_name"];
  const userName = typeof metadataName === "string" && metadataName ? metadataName : user?.email ?? "RecruitFlow user";
  const subtitle = role === "admin" ? "Platform Admin" : "Customer";

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b bg-card/80 px-4 backdrop-blur sm:px-6">
      <SidebarTrigger />
      <div className="ml-auto flex items-center gap-3">
        {showCompanySwitcher && (
          // Admins work "on behalf of" a customer by choosing their company here.
          <Select value={activeCompanyId ?? "all"} onValueChange={(v) => setActiveCompanyId(v === "all" ? null : v)}>
            <SelectTrigger className="h-9 w-56 bg-card" aria-label="Working as company"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All companies</SelectItem>
              {companies.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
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
