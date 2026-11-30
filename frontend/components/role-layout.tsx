"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MaterialIcon } from "@/components/ui/material-icon";
import { api } from "@/lib/api";
import { homeForRole, useAuthStore } from "@/lib/auth-store";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";

const navigation: Record<Role, { href: string; label: string; icon: string }[]> = {
  SUPER_ADMIN: [
    { href: "/admin", label: "Dashboard", icon: "dashboard" },
    { href: "/admin/setup", label: "Academic Setup", icon: "tune" },
    { href: "/admin/approvals", label: "Approval Queue", icon: "fact_check" },
  ],
  LECTURER: [{ href: "/lecturer", label: "My Courses", icon: "menu_book" }],
  STUDENT: [
    { href: "/student", label: "Academic Results", icon: "school" },
    { href: "/student/registration", label: "Course Registration", icon: "edit_note" },
    { href: "/student/history", label: "Course Form History", icon: "history_edu" },
    { href: "/student/slip", label: "Result Slip", icon: "description" },
  ],
};

const roleLabel: Record<Role, string> = {
  SUPER_ADMIN: "Super Admin",
  LECTURER: "Lecturer",
  STUDENT: "Student",
};

const roleIcon: Record<Role, string> = {
  SUPER_ADMIN: "admin_panel_settings",
  LECTURER: "co_present",
  STUDENT: "person",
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
    <div className="min-h-screen bg-muted/20 md:flex">
      <aside className="no-print flex flex-col justify-between border-b bg-card p-5 md:w-64 md:border-b-0 md:border-r">
        <div>
          <div className="flex items-center gap-2.5 pb-4 border-b">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <MaterialIcon name="school" filled className="text-[20px]" />
            </div>
            <div>
              <p className="text-sm font-semibold leading-none">Results Portal</p>
              <p className="mt-1 text-xs text-muted-foreground">University Academic</p>
            </div>
          </div>

          <div className="mt-4 rounded-lg border bg-muted/40 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MaterialIcon name={roleIcon[role]} className="text-[18px] text-primary" />
                <span className="text-sm font-medium">{roleLabel[role]}</span>
              </div>
              <Badge variant="outline" className="text-[10px]">{user.identifier}</Badge>
            </div>
            {(user.first_name || user.last_name) ? (
              <p className="mt-1.5 truncate text-xs text-muted-foreground">
                {user.first_name} {user.last_name}
              </p>
            ) : null}
          </div>

          <nav className="mt-5 flex gap-1.5 text-sm md:flex-col">
            {navigation[role].map((item) => {
              const active = pathname === item.href || (item.href !== "/admin" && item.href !== "/lecturer" && item.href !== "/student" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 rounded-md px-3 py-2 transition-colors",
                    active
                      ? "bg-primary text-primary-foreground font-medium"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <MaterialIcon name={item.icon} filled={active} className="text-[18px]" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <Button
          variant="outline"
          className="mt-6 w-full justify-start gap-2"
          onClick={async () => {
            await api.post("/auth/logout/");
            logout();
            router.replace("/login");
          }}
        >
          <MaterialIcon name="logout" className="text-[18px]" />
          Sign out
        </Button>
      </aside>
      <section className="flex-1 p-5 md:p-8">{children}</section>
    </div>
  );
}
