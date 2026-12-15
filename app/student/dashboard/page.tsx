import Link from "next/link";
import { ArrowUpRight, BookOpen, CalendarDays, ClipboardList, FileText, MessageSquareText } from "lucide-react";
import { requireUser } from "@/lib/auth";

type EnrollmentSummary = {
  id: string;
  progress: number | null;
  courses: { title: string | null; slug: string | null }[] | null;
};

export const metadata = { title: "Student Dashboard" };
export default async function StudentDashboard() {
  const { supabase, user } = await requireUser();
  const [{ data: profile }, { data: enrollments }, { data: announcements }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase.from("enrollments").select("id, progress, courses(title, slug)").eq("student_id", user.id).limit(4),
    supabase.from("announcements").select("id, title, body, created_at").eq("published", true).order("created_at", { ascending: false }).limit(3),
  ]);
  const name = profile?.full_name || user.user_metadata?.full_name || "Student";
  return <><div className="portal-heading"><div><span className="eyebrow"><i />YOUR CCI LEARNING SPACE</span><h1>Good to see you, {name.split(" ")[0]}.</h1><p>Here&apos;s your learning space at a glance.</p></div><Link href="/student/courses" className="button button-primary">Explore my courses <ArrowUpRight size={16} /></Link></div>
    <div className="portal-grid"><div className="portal-metric"><span>Enrolled courses</span><strong>{enrollments?.length ?? 0}</strong><small>Courses linked to your account</small></div><div className="portal-metric"><span>Announcements</span><strong>{announcements?.length ?? 0}</strong><small>Latest institute updates</small></div><div className="portal-metric"><span>Learning support</span><strong>Ready</strong><small>Submit a doubt anytime</small></div></div>
    <div className="portal-card" style={{ marginBottom: 15 }}><h2>Your enrolled courses</h2>{enrollments?.length ? <div className="portal-list">{enrollments.map((item: EnrollmentSummary) => <div key={item.id} className="portal-list-item"><div><strong>{item.courses?.[0]?.title || "Course"}</strong><br /><span>{item.progress ?? 0}% progress</span></div><Link href={`/student/courses`}><ArrowUpRight size={17} /></Link></div>)}</div> : <div className="portal-empty"><BookOpen size={27} /><h3>No courses linked yet</h3><p>Your enrolled programmes will appear here once the CCI administration links them to your account.</p></div>}</div>
    <div className="portal-card"><h2>Recent announcements</h2>{announcements?.length ? <div className="portal-list">{announcements.map((item) => <div key={item.id} className="portal-list-item"><div><strong>{item.title}</strong><br /><span>{item.body?.slice(0, 120) || "Institute update"}</span></div><span>{new Date(item.created_at).toLocaleDateString("en-IN")}</span></div>)}</div> : <div className="portal-empty"><CalendarDays size={25} /><h3>You&apos;re all caught up</h3><p>New class updates and announcements will show up here when they are published.</p></div>}</div>
    <div className="portal-grid" style={{ marginTop: 15 }}><Link href="/student/materials" className="portal-card"><FileText color="#315cff" /><h2>Study materials</h2><span className="portal-muted">Open your notes and resources</span></Link><Link href="/student/tests" className="portal-card"><ClipboardList color="#315cff" /><h2>Upcoming tests</h2><span className="portal-muted">See assigned assessments</span></Link><Link href="/student/doubts" className="portal-card"><MessageSquareText color="#315cff" /><h2>Ask a doubt</h2><span className="portal-muted">Get help with a tough topic</span></Link></div>
  </>;
}
