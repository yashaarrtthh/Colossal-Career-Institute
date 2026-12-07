import Link from "next/link";
import { ArrowUpRight, Atom, Dna, Compass, Sparkles } from "lucide-react";
import type { Course } from "@/lib/courses";

const symbols = { blue: Atom, orange: Dna, lime: Compass, violet: Sparkles };
export function CourseCard({ course, index = 0 }: { course: Course; index?: number }) {
  const Symbol = symbols[course.tone];
  return <article className={`course-card tone-${course.tone}`}>
    <div className="course-card-top"><span className="course-index">0{index + 1}</span><span className="course-icon"><Symbol size={23} strokeWidth={1.7} /></span></div>
    <div className="course-card-content">
      <span className="course-eyebrow">{course.eyebrow}</span>
      <h3>{course.title}</h3>
      <p>{course.description}</p>
      <div className="course-tags">{course.subjects.map((subject) => <span key={subject}>{subject}</span>)}</div>
    </div>
    <div className="course-card-bottom"><span>{course.audience}</span><Link href={`/courses/${course.slug}`} aria-label={`Explore ${course.title}`}><ArrowUpRight size={18} /></Link></div>
  </article>;
}
