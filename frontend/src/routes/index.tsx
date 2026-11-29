import { useEffect } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";

import { homeForRole, useAuthStore } from "@/lib/auth-store";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  const user = useAuthStore((state) => state.user);
  const checked = useAuthStore((state) => state.checked);
  const router = useRouter();

  useEffect(() => {
    if (!checked) return;
    router.navigate({ to: homeForRole(user?.role), replace: true });
  }, [checked, user, router]);

  return null;
}