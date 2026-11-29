"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { homeForRole, useAuthStore } from "@/lib/auth-store";
import type { Role } from "@/lib/types";

const navigation: Record<Role, { href: string; label: string }[]> = {
  SUPER_ADMIN: [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/setup", label: "Setup" },
    { href: "/admin/approvals", label: "Approval Queue" },
  ],
  LECTURER: [{ href: "/lecturer", label: "My Courses" }],
  STUDENT: [
    { href: "/student", label: "Results" },
    { href: "/student/slip", label: "Result Slip" },
  ],
};

export function RoleLayout({ role, children }: { role: Role; children: React.ReactNode }) {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (user && user.role !== role) {
      router.replace(homeForRole(user.role));
    }
  }, [role, router, user]);

  if (!user || user.role !== role) return null;

  return (
    <div className="min-h-screen md:flex">
      <aside className="no-print border-b bg-card p-5 md:w-64 md:border-b-0 md:border-r">
        <p className="text-lg font-semibold capitalize">{role === "SUPER_ADMIN" ? "Admin" : role.toLowerCase()}</p>
        <p className="mb-6 text-xs text-muted-foreground">{user.identifier}</p>
        <nav className="flex gap-2 text-sm md:flex-col">
          {navigation[role].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={pathname === item.href ? "font-semibold text-primary" : "text-muted-foreground hover:text-foreground"}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <Button
          variant="outline"
          className="mt-6 w-full"
          onClick={async () => {
            await api.post("/auth/logout/");
            logout();
            router.replace("/login");
          }}
        >
          Sign out
        </Button>
      </aside>
      <section className="flex-1 p-5 md:p-8">{children}</section>
    </div>
  );
}