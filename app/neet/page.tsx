import type { Metadata } from "next";
import { PublicHero } from "@/components/public-hero";
import { SectionHeading } from "@/components/section-heading";
import { CourseCard } from "@/components/course-card";
import { getCourse } from "@/lib/courses";

export const metadata: Metadata = { title: "NEET UG Preparation", description: "Explore NEET UG preparation across Physics, Chemistry and Biology at Colossal Career Institute, Kota." };
export default function NeetPage() { const course = getCourse("neet-ug")!; return <><PublicHero eyebrow="MEDICAL ENTRANCE" title="Prepare with clarity, consistency and care." description="A focused NEET UG learning path across Physics, Chemistry and Biology, with concept learning, practice, test series and doubt support." tag="PHYSICS · CHEMISTRY · BIOLOGY" /><section className="content-section"><div className="container two-col-content"><div><SectionHeading eyebrow="NEET AT CCI" title="Make your preparation count." description="Build a stronger understanding of the syllabus and bring learning, practice and revision into a consistent rhythm." /><ul className="feature-list"><li>Physics, Chemistry and Biology</li><li>Concept-building and regular practice</li><li>Test series and doubt-solving support</li><li>Online and offline learning options</li></ul></div><CourseCard course={course} index={1} /></div></section></>; }
