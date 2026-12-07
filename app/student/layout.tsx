import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { PortalSidebar } from "@/components/portal-sidebar";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  try { await requireUser(); } catch { redirect("/login?next=/student/dashboard"); }
  return <div className="portal-page"><div className="portal-shell"><PortalSidebar kind="student" /><div className="portal-main">{children}</div></div></div>;
}
