import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Clock3, GraduationCap, MonitorPlay, NotebookPen } from "lucide-react";
import { courses, getCourse } from "@/lib/courses";
import { PublicHero } from "@/components/public-hero";

export function generateStaticParams() { return courses.map((course) => ({ slug: course.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const course = getCourse(slug);
  return { title: course?.title || "Course", description: course?.description };
}
export default async function CourseDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const course = getCourse(slug); if (!course) notFound();
  return <><PublicHero eyebrow={course.eyebrow} title={course.title} description={course.description} tag={course.audience} /><section className="content-section"><div className="container two-col-content"><div><span className="eyebrow"><i />PROGRAMME OVERVIEW</span><h2 style={{ margin: "14px 0", color: "var(--navy)", fontSize: 36, letterSpacing: "-.06em" }}>A stronger foundation for what comes next.</h2><p style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.85 }}>CCI offers focused preparation in the subjects relevant to this programme. The learning approach combines concept clarity, consistent practice, assessments where applicable and doubt-solving support.</p><ul className="feature-list">{["Concept-focused subject learning", "Practice and revision support", "Test series where applicable", "Doubt-solving sessions", "Online and offline learning options"].map((item) => <li key={item}><CheckCircle2 size={17} />{item}</li>)}</ul><Link className="button button-primary" href="/admissions">Enquire about this programme <ArrowUpRight size={17} /></Link></div><div className="placeholder-panel"><h3>Programme snapshot</h3><p><strong>For:</strong> {course.audience}</p><p><strong>Subjects:</strong> {course.subjects.join(", ")}</p><p><strong>Learning modes:</strong> {course.mode}</p><p className="portal-muted">Batch timings, duration, fees and current availability are confirmed directly by CCI.</p><div className="feature-list"><li><GraduationCap size={17} />Structured academic guidance</li><li><NotebookPen size={17} />Assessments and practice</li><li><MonitorPlay size={17} />Online and offline options</li><li><Clock3 size={17} />Batch details on enquiry</li></div></div></div></section></>;
}
