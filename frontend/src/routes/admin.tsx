import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { useRoleGate } from "@/components/auth-gate";

export const Route = createFileRoute("/admin")({
  component: AdminLayout,
});

function AdminLayout() {
  const allowed = useRoleGate("SUPER_ADMIN");
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  if (!allowed) return null;

  return (
    <div className="min-h-screen md:flex">
      <aside className="no-print border-b bg-card p-5 md:w-64 md:border-b-0 md:border-r">
        <p className="text-lg font-semibold">Admin</p>
        <p className="mb-6 text-xs text-muted-foreground">{user?.identifier}</p>
        <nav className="flex gap-2 text-sm md:flex-col">
          <Link to="/admin" activeProps={{ className: "font-semibold" }}>Overview</Link>
          <Link to="/admin/setup" activeProps={{ className: "font-semibold" }}>Setup</Link>
          <Link to="/admin/approvals" activeProps={{ className: "font-semibold" }}>Approval Queue</Link>
        </nav>
        <Button
          variant="outline"
          className="mt-6 w-full"
          onClick={async () => {
            await api.post("/auth/logout/");
            logout();
            navigate({ to: "/login", replace: true });
          }}
        >
          Sign out
        </Button>
      </aside>
      <section className="flex-1 p-5 md:p-8">
        <Outlet />
      </section>
    </div>
  );
}