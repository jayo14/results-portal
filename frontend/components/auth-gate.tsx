"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import type { User } from "@/lib/types";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const setUser = useAuthStore((state) => state.setUser);
  const checked = useAuthStore((state) => state.checked);
  const user = useAuthStore((state) => state.user);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (checked) return;
    api
      .get<User>("/auth/me/")
      .then((user) => setUser(user))
      .catch(() => setUser(null));
  }, [checked, setUser]);

  useEffect(() => {
    if (!checked || pathname === "/login") return;
    if (!user) router.replace("/login");
  }, [checked, pathname, router, user]);

  if (!checked) {
    return (
      <main className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading portal...
      </main>
    );
  }
  return <>{children}</>;
}