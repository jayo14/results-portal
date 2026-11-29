import { create } from "zustand";

import type { Role, User } from "@/lib/types";

interface AuthState {
  user: User | null;
  checked: boolean;
  setUser: (user: User | null) => void;
  setChecked: (checked: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  checked: false,
  setUser: (user) => set({ user, checked: true }),
  setChecked: (checked) => set({ checked }),
  logout: () => set({ user: null, checked: true }),
}));

export function homeForRole(role: Role | undefined) {
  if (role === "SUPER_ADMIN") return "/admin";
  if (role === "LECTURER") return "/lecturer";
  if (role === "STUDENT") return "/student";
  return "/login";
}