export type Course = {
  slug: string;
  title: string;
  eyebrow: string;
  audience: string;
  subjects: string[];
  description: string;
  mode: string;
  tone: "blue" | "orange" | "lime" | "violet";
};

export const courses: Course[] = [
  {
    slug: "jee-main-advanced",
    title: "IIT-JEE Main & Advanced",
    eyebrow: "ENGINEERING ENTRANCE",
    audience: "Students preparing for JEE Main and Advanced",
    subjects: ["Physics", "Chemistry", "Mathematics"],
    description: "Build strong fundamentals, sharpen problem-solving and prepare with a focused study rhythm for engineering entrance examinations.",
    mode: "Online · Offline · Test series · Doubt support",
    tone: "blue",
  },
  {
    slug: "neet-ug",
    title: "NEET UG",
    eyebrow: "MEDICAL ENTRANCE",
    audience: "Students preparing for NEET UG",
    subjects: ["Physics", "Chemistry", "Biology"],
    description: "A structured approach to concepts, practice and revision for students working towards medical entrance examinations.",
    mode: "Online · Offline · Test series · Doubt support",
    tone: "orange",
  },
  {
    slug: "class-9-foundation",
    title: "Class 9 Foundation",
    eyebrow: "EARLY FOUNDATION",
    audience: "Students in Class 9",
    subjects: ["Physics", "Chemistry", "Mathematics", "Biology"],
    description: "Build confidence early with clear explanations, disciplined practice and a stronger understanding of school-level science and mathematics.",
    mode: "Online · Offline",
    tone: "lime",
  },
  {
    slug: "class-10-foundation",
    title: "Class 10 Foundation",
    eyebrow: "EARLY FOUNDATION",
    audience: "Students in Class 10",
    subjects: ["Physics", "Chemistry", "Mathematics", "Biology"],
    description: "Strengthen your school concepts while developing the academic habits that support future competitive-exam preparation.",
    mode: "Online · Offline",
    tone: "violet",
  },
  {
    slug: "class-11-science",
    title: "Class 11 Science",
    eyebrow: "SENIOR SECONDARY",
    audience: "Students in Class 11 Science",
    subjects: ["Physics", "Chemistry", "Mathematics", "Biology"],
    description: "Make the transition to senior-secondary science with concept-first learning and a consistent practice routine.",
    mode: "Online · Offline · Doubt support",
    tone: "blue",
  },
  {
    slug: "class-12-science",
    title: "Class 12 Science",
    eyebrow: "SENIOR SECONDARY",
    audience: "Students in Class 12 Science",
    subjects: ["Physics", "Chemistry", "Mathematics", "Biology"],
    description: "Bring concepts, application and revision together with a learning plan aligned to your academic and entrance goals.",
    mode: "Online · Offline · Test series",
    tone: "orange",
  },
];

export function getCourse(slug: string) {
  return courses.find((course) => course.slug === slug);
}
