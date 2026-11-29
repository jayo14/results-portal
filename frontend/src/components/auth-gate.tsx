import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";

import { api } from "@/lib/api";
import type { User } from "@/lib/types";
import { homeForRole, useAuthStore } from "@/lib/auth-store";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const setUser = useAuthStore((state) => state.setUser);
  const checked = useAuthStore((state) => state.checked);
  const router = useRouter();

  useEffect(() => {
    if (checked) return;
    api
      .get<User>("/auth/me/")
      .then((user) => setUser(user))
      .catch(() => setUser(null))
      .finally(() => {
        if (window.location.pathname === "/login") return;
        router.invalidate();
      });
  }, [checked, setUser, router]);

  if (!checked) {
    return (
      <main className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading portal...
      </main>
    );
  }
  return <>{children}</>;
}

export function useRoleGate(role: "SUPER_ADMIN" | "LECTURER" | "STUDENT") {
  const user = useAuthStore((state) => state.user);
  const router = useRouter();

  useEffect(() => {
    if (user && user.role !== role) {
      router.navigate({ to: homeForRole(user.role), replace: true });
    }
  }, [user, role, router]);

  return user?.role === role;
}