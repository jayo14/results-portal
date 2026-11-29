"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { homeForRole, useAuthStore } from "@/lib/auth-store";

export default function HomePage() {
  const user = useAuthStore((state) => state.user);
  const checked = useAuthStore((state) => state.checked);
  const router = useRouter();

  useEffect(() => {
    if (!checked) return;
    router.replace(homeForRole(user?.role));
  }, [checked, router, user]);

  return null;
}