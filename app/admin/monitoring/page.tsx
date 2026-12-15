import { AdminMonitoringDashboard } from "@/components/admin-monitoring-dashboard";
export const metadata = { title: "Exam monitoring" };
export default function MonitoringPage() { return <><div className="portal-heading"><div><span className="eyebrow"><i />TEACHER PANEL</span><h1>Live examination monitoring</h1><p>Server-recorded attempt status and recent activity. Refreshes every 15 seconds.</p></div></div><AdminMonitoringDashboard /></>; }
