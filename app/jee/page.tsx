import type { Metadata } from "next";
import { PublicHero } from "@/components/public-hero";
import { SectionHeading } from "@/components/section-heading";
import { CourseCard } from "@/components/course-card";
import { getCourse } from "@/lib/courses";

export const metadata: Metadata = { title: "IIT-JEE Main & Advanced Preparation", description: "Explore IIT-JEE Main and Advanced preparation at Colossal Career Institute, Kota." };
export default function JeePage() { const course = getCourse("jee-main-advanced")!; return <><PublicHero eyebrow="ENGINEERING ENTRANCE" title="Build the thinking behind every right answer." description="Focused IIT-JEE Main and Advanced preparation across Physics, Chemistry and Mathematics, with online and offline learning options." tag="PHYSICS · CHEMISTRY · MATHEMATICS" /><section className="content-section"><div className="container two-col-content"><div><SectionHeading eyebrow="JEE AT CCI" title="Learn the concept. Apply the concept." description="Good preparation is more than memorising formulae. It is the ability to understand a problem, choose an approach and work through it with confidence." /><ul className="feature-list"><li>Concept-first subject learning</li><li>Practice focused on problem-solving</li><li>Test series and doubt-solving support</li><li>Online and offline learning options</li></ul></div><CourseCard course={course} index={0} /></div></section></>; }
