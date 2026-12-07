
import { requireAdmin } from "@/lib/auth";
import { PortalSidebar } from "@/components/portal-sidebar";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();

  return (
    <div className="portal-page">
      <div className="portal-shell">
        <PortalSidebar kind="admin" />
        <div className="portal-main">{children}</div>
      </div>
    </div>
  );
}
