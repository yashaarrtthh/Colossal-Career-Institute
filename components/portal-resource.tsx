import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { BookOpen, FileText, Video, ClipboardList, Award, Download, ExternalLink } from "lucide-react";

const resources: Record<string, { title: string; description: string; table: string; icon: typeof BookOpen; emptyTitle: string; emptyText: string }> = {
  courses: { title: "My courses", description: "Programmes that CCI has linked to your student account.", table: "enrollments", icon: BookOpen, emptyTitle: "No enrolled courses yet", emptyText: "Your course access will appear here once the CCI team links an enrolment to your account." },
  lectures: { title: "Recorded lectures", description: "Published lecture links for your enrolled learning path.", table: "lectures", icon: Video, emptyTitle: "No lectures published yet", emptyText: "Your course lectures will appear here when they are published by CCI." },
  materials: { title: "Study materials", description: "Notes, worksheets and other course resources shared by CCI.", table: "study_materials", icon: FileText, emptyTitle: "No study materials yet", emptyText: "When your teacher shares notes or worksheets, they will appear here." },
  tests: { title: "Tests & assessments", description: "Assessments assigned to your learning group.", table: "tests", icon: ClipboardList, emptyTitle: "No tests assigned", emptyText: "Assigned tests and their schedules will appear here." },
  results: { title: "My test results", description: "Your submitted test attempts and published scores.", table: "test_attempts", icon: Award, emptyTitle: "No results available", emptyText: "Your results will be visible here after you submit an assessment and CCI publishes the score." },
};

export async function PortalResource({ resource }: { resource: keyof typeof resources }) {
  const config = resources[resource];
  const Icon = config.icon;
  const { supabase, user } = await requireUser();
  let rows: any[] = [];
  if (resource === "courses") {
    const { data } = await supabase.from("enrollments").select("id, progress, status, created_at, courses(title, slug)").eq("student_id", user.id).order("created_at", { ascending: false }); rows = data || [];
  } else if (resource === "lectures") {
    const { data } = await supabase.from("lectures").select("id, title, description, video_url, live_url, starts_at, created_at, courses(title)").eq("published", true).order("created_at", { ascending: false }).limit(100); rows = data || [];
  } else if (resource === "materials") {
    const { data } = await supabase.from("study_materials").select("id, title, description, file_url, file_type, created_at, courses(title)").eq("published", true).order("created_at", { ascending: false }).limit(100); rows = data || [];
  } else if (resource === "tests") {
    const { data } = await supabase.from("tests").select("id, title, description, starts_at, duration_minutes, courses(title)").eq("published", true).order("starts_at", { ascending: true }).limit(100); rows = data || [];
  } else {
    const { data } = await supabase.from("test_attempts").select("id, score, max_score, submitted_at, tests(title)").eq("student_id", user.id).order("submitted_at", { ascending: false }).limit(100); rows = data || [];
  }
  return <><div className="portal-heading"><div><span className="eyebrow"><i />STUDENT PORTAL</span><h1>{config.title}</h1><p>{config.description}</p></div></div>
    {rows.length ? <div className="portal-card"><div className="portal-list">{rows.map((row) => <div className="portal-list-item" key={row.id}><div><strong>{row.courses?.title || row.tests?.title || row.title || "Learning item"}</strong><br /><span>{row.description || (resource === "courses" ? `${row.progress ?? 0}% complete · ${row.status || "Enrolled"}` : resource === "results" ? `Score: ${row.score ?? "—"} / ${row.max_score ?? "—"}` : resource === "tests" ? `${row.duration_minutes ?? "—"} minutes` : "CCI learning resource")}</span></div>
      {resource === "lectures" && (row.live_url || row.video_url) && <a href={row.live_url || row.video_url} target="_blank" rel="noreferrer" aria-label={row.live_url ? "Join live class" : "Open lecture"}>{row.live_url ? "Join class" : "Watch lecture"} <ExternalLink size={14} /></a>}
      {resource === "materials" && row.file_url && <a href={row.file_url} target="_blank" rel="noreferrer" aria-label="Download study material"><Download size={16} /></a>}
      {resource === "tests" && <Link className="portal-open-test" href={`/student/tests/${row.id}`}>Open test <ExternalLink size={14} /></Link>}
      {resource === "results" && <span>{row.submitted_at ? new Date(row.submitted_at).toLocaleDateString("en-IN") : "—"}</span>}
    </div>)}</div></div> : <div className="portal-card portal-empty"><Icon size={30} /><h3>{config.emptyTitle}</h3><p>{config.emptyText}</p></div>}
  </>;
}
