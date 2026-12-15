import Link from "next/link";
import { ArrowUpRight, Users, BookOpen, MessageSquareText, GraduationCap, CalendarClock } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
export const metadata = { title: "Admin Dashboard" };
export default async function AdminDashboard() {
  const { supabase, profile } = await requireAdmin();
  const [students, enquiries, courses, faculty, doubts] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student"),
    supabase.from("enquiries").select("id", { count: "exact", head: true }).eq("status", "new"),
    supabase.from("courses").select("id", { count: "exact", head: true }),
    supabase.from("faculty").select("id", { count: "exact", head: true }),
    supabase.from("doubt_tickets").select("id", { count: "exact", head: true }).eq("status", "open"),
  ]);
  const { data: latest } = await supabase.from("enquiries").select("id, student_name, phone, target_exam, status, created_at").order("created_at", { ascending: false }).limit(5);
  const metrics = [
    { label: "Student accounts", value: students.count ?? 0, Icon: Users, href: "/admin/students" },
    { label: "New enquiries", value: enquiries.count ?? 0, Icon: MessageSquareText, href: "/admin/enquiries" },
    { label: "Courses", value: courses.count ?? 0, Icon: BookOpen, href: "/admin/courses" },
    { label: "Faculty profiles", value: faculty.count ?? 0, Icon: GraduationCap, href: "/admin/faculty" },
    { label: "Open doubts", value: doubts.count ?? 0, Icon: CalendarClock, href: "/admin/doubts" },
  ];
  return <><div className="portal-heading"><div><span className="eyebrow"><i />INSTITUTE CONTROL CENTRE</span><h1>Good evening{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}.</h1><p>Here&apos;s what&apos;s happening across CCI today.</p></div><Link className="button button-primary" href="/admin/enquiries">Review enquiries <ArrowUpRight size={16} /></Link></div>
    <div className="portal-grid">{metrics.map(({ label, value, Icon, href }) => <Link className="portal-metric" key={label} href={href}><span>{label}</span><strong>{value}</strong><small><Icon size={13} /> Open section <ArrowUpRight size={12} /></small></Link>)}</div>
    <div className="portal-card"><h2>Latest admission enquiries</h2>{latest?.length ? <table className="portal-table"><thead><tr><th>Student</th><th>Mobile</th><th>Target</th><th>Status</th><th>Received</th></tr></thead><tbody>{latest.map((row) => <tr key={row.id}><td>{row.student_name}</td><td>{row.phone}</td><td>{row.target_exam}</td><td>{row.status}</td><td>{new Date(row.created_at).toLocaleDateString("en-IN")}</td></tr>)}</tbody></table> : <div className="portal-empty"><MessageSquareText size={27} /><h3>No enquiries yet</h3><p>New admission enquiries will appear here after the public form is connected to Supabase.</p></div>}</div>
  </>;
}
