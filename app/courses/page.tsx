
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { CourseCard } from "@/components/course-card";
import { PublicHero } from "@/components/public-hero";
import { SectionHeading } from "@/components/section-heading";

export const metadata: Metadata = {
  title: "Courses & Programmes",
  description:
    "Explore IIT-JEE, NEET UG and Class 9–12 Foundation programmes at Colossal Career Institute, Kota.",
};

export default async function CoursesPage() {
  const supabase = await createClient();

  const { data: rows, error } = await supabase
    .from("courses")
    .select("*")
    .eq("published", true)
    .order("created_at", { ascending: true });

  if (error) {
  console.error("SUPABASE ERROR:", {
    message: error.message,
    code: error.code,
    details: error.details,
    hint: error.hint,
  });
}

  const tones = ["blue", "orange", "lime", "violet"] as const;

  const courses = (rows ?? []).map((course, index) => ({
    slug: course.slug,
    title: course.title,
    eyebrow: (course.category || "CCI PROGRAMME").toUpperCase(),
    audience: course.level
      ? `Students in ${course.level}`
      : "CCI students",
    subjects: course.subjects ?? [],
    description: course.description ?? "",
    mode: Array.isArray(course.mode)
      ? course.mode.join(" · ")
      : course.mode ?? "",
    tone: tones[index % tones.length],
  }));

  return (
    <>
      <PublicHero
        eyebrow="PROGRAMMES AT CCI"
        title="A focused path for every ambitious learner."
        description="Explore preparation programmes for engineering and medical entrances, alongside foundation learning for Classes 9 to 12."
        tag="JEE · NEET · FOUNDATION"
      />

      <section className="content-section">
        <div className="container">
          <SectionHeading
            eyebrow="CHOOSE YOUR PROGRAMME"
            title="Start with where you are."
            description="Each programme is designed around the subjects and academic stage listed below. Contact CCI for current batch availability and fee details."
          />

          <div
            className="page-course-grid"
            style={{ marginTop: 35 }}
          >
            {courses.map((course, index) => (
              <CourseCard
                key={course.slug}
                course={course}
                index={index}
              />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
