import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";

import { api } from "@/lib/api";
import type { User } from "@/lib/types";
import { homeForRole, useAuthStore } from "@/lib/auth-store";

export const Route = createFileRoute("/")({
  loader: async () => {
    try {
      const user = await api.get<User>("/auth/me/");
      throw redirect({ to: homeForRole(user.role) });
    } catch (error) {
      if (error && typeof error === "object" && "isRedirect" in error) throw error;
      throw redirect({ to: "/login" });
    }
  },
  component: HomePage,
});

function HomePage() {
  const user = useAuthStore((state) => state.user);
  const router = useRouter();
  router.navigate({ to: homeForRole(user?.role), replace: true });
  return null;
}