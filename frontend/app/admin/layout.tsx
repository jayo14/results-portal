import { RoleLayout } from "@/components/role-layout";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <RoleLayout role="SUPER_ADMIN">{children}</RoleLayout>;
}