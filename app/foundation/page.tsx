import type { Metadata } from "next";
import { PublicHero } from "@/components/public-hero";
import { courses } from "@/lib/courses";
import { CourseCard } from "@/components/course-card";

export const metadata: Metadata = { title: "Foundation Courses for Classes 9–12", description: "Build strong academic foundations in Physics, Chemistry, Mathematics and Biology at CCI Kota." };
export default function FoundationPage() { const foundation = courses.filter((c) => c.slug.includes("foundation") || c.slug.includes("class-11") || c.slug.includes("class-12")); return <><PublicHero eyebrow="FOUNDATION · CLASSES 9–12" title="Build the base. Make the next leap." description="Strengthen your understanding of school science and mathematics while developing the study habits that support future academic goals." tag="CLASSES 9 · 10 · 11 · 12" /><section className="content-section"><div className="container"><div className="section-heading"><span className="eyebrow"><i />FOUNDATION PROGRAMMES</span><h2>Strong fundamentals travel far.</h2><p>Explore the available class-wise pathways. Programme details and current batch availability are confirmed by the institute.</p></div><div className="page-course-grid" style={{ marginTop: 32 }}>{foundation.map((c,i) => <CourseCard key={c.slug} course={c} index={i} />)}</div></div></section></>; }
