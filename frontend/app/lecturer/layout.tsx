import { RoleLayout } from "@/components/role-layout";

export default function LecturerLayout({ children }: { children: React.ReactNode }) {
  return <RoleLayout role="LECTURER">{children}</RoleLayout>;
}