import { RoleGuard } from "@/components/auth/role-guard";
import { AppHeader } from "@/components/layout/app-header";

/**
 * Candidate routes use the same top navigation as public job discovery.
 * Operational areas such as HR and Admin stay in the separate sidebar shell.
 */
export default function CandidateLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={["CANDIDATE"]}>
      <div className="min-h-[100dvh] bg-[#F7F6F2]">
        <AppHeader />
        {children}
      </div>
    </RoleGuard>
  );
}
