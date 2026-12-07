"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, LoaderCircle, Plus } from "lucide-react";

type Field = { key: string; label: string; type?: "text" | "textarea" | "number" | "url" | "datetime-local" | "checkbox"; placeholder?: string; wide?: boolean };
const configs: Record<string, { title: string; fields: Field[] }> = {
  enrollments: { title: "Enrol a student", fields: [ { key: "student_id", label: "Student profile ID (UUID)" }, { key: "course_id", label: "Course ID (UUID)" }, { key: "status", label: "Status", placeholder: "active" }, { key: "progress", label: "Progress (0–100)", type: "number" } ] },
  courses: { title: "Add a course", fields: [
    { key: "title", label: "Course title" }, { key: "slug", label: "URL slug", placeholder: "class-11-science" }, { key: "category", label: "Category", placeholder: "Foundation / Entrance preparation" }, { key: "level", label: "Class / level" }, { key: "subjects", label: "Subjects (comma separated)", wide: true }, { key: "mode", label: "Learning modes (comma separated)", placeholder: "online,offline", wide: true }, { key: "description", label: "Description", type: "textarea", wide: true }, { key: "published", label: "Publish immediately", type: "checkbox" },
  ] },
  faculty: { title: "Add a faculty profile", fields: [ { key: "full_name", label: "Faculty name" }, { key: "subject", label: "Subject" }, { key: "qualification", label: "Qualification" }, { key: "experience_years", label: "Experience (years)", type: "number" }, { key: "photo_url", label: "Photo URL", type: "url", wide: true }, { key: "bio", label: "Introduction", type: "textarea", wide: true }, { key: "published", label: "Publish profile", type: "checkbox" } ] },
  announcements: { title: "Create an announcement", fields: [ { key: "title", label: "Announcement title", wide: true }, { key: "body", label: "Announcement message", type: "textarea", wide: true }, { key: "published", label: "Publish immediately", type: "checkbox" } ] },
  lectures: { title: "Add a lecture", fields: [ { key: "title", label: "Lecture title" }, { key: "course_id", label: "Course ID (optional)" }, { key: "description", label: "Description", type: "textarea", wide: true }, { key: "video_url", label: "Recorded video URL", type: "url" }, { key: "live_url", label: "Live class URL", type: "url" }, { key: "starts_at", label: "Start time", type: "datetime-local" }, { key: "duration_minutes", label: "Duration (minutes)", type: "number" }, { key: "published", label: "Publish lecture", type: "checkbox" } ] },
  materials: { title: "Add study material", fields: [ { key: "title", label: "Material title" }, { key: "course_id", label: "Course ID (optional)" }, { key: "description", label: "Description", type: "textarea", wide: true }, { key: "file_url", label: "File URL", type: "url", wide: true }, { key: "file_type", label: "File type", placeholder: "PDF / Worksheet / Image" }, { key: "published", label: "Publish material", type: "checkbox" } ] },
  tests: { title: "Create an online MCQ test", fields: [ { key: "title", label: "Test title" }, { key: "course_id", label: "Course ID (optional)" }, { key: "description", label: "Instructions", type: "textarea", wide: true }, { key: "starts_at", label: "Start time", type: "datetime-local" }, { key: "duration_minutes", label: "Duration (minutes)", type: "number" }, { key: "max_score", label: "Maximum score", type: "number" }, { key: "questions", label: "Questions JSON", type: "textarea", wide: true, placeholder: '[{"id":"q1","prompt":"2 + 2 = ?","options":["2","3","4","5"],"correctOptionIndex":2,"marks":1}]' }, { key: "published", label: "Publish test", type: "checkbox" } ] },
};

export function AdminRecordForm({ section }: { section: string }) {
  const config = configs[section]; const router = useRouter();
  const [values, setValues] = useState<Record<string, string | boolean>>({ published: false, duration_minutes: "60", max_score: "" });
  const [loading, setLoading] = useState(false); const [message, setMessage] = useState(""); const [error, setError] = useState("");
  if (!config) return null;
  function update(key: string, value: string | boolean) { setValues((current) => ({ ...current, [key]: value })); }
  async function submit(e: FormEvent) {
    e.preventDefault(); setLoading(true); setError(""); setMessage("");
    try {
      const payload: Record<string, unknown> = {};
      for (const field of config.fields) {
        const raw = values[field.key];
        if (raw === undefined || raw === "") continue;
        if (field.type === "checkbox") payload[field.key] = Boolean(raw);
        else if (["duration_minutes", "max_score", "experience_years", "progress"].includes(field.key)) payload[field.key] = Number(raw);
        else if (field.key === "subjects" || field.key === "mode") payload[field.key] = String(raw).split(",").map((item) => item.trim()).filter(Boolean);
        else if (field.key === "questions") payload[field.key] = JSON.parse(String(raw));
        else if (field.key === "starts_at") payload[field.key] = new Date(String(raw)).toISOString();
        else payload[field.key] = raw;
      }
      const response = await fetch("/api/admin/records", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ table: section === "materials" ? "study_materials" : section, data: payload }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Could not create record.");
      setMessage("Record created."); setValues({ published: false, duration_minutes: "60", max_score: "" }); router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "Check the form and try again."); }
    finally { setLoading(false); }
  }
  return <details className="admin-create"><summary><Plus size={16} /> {config.title} <ArrowUpRight size={14} /></summary><form onSubmit={submit} className="admin-create-form"><div className="form-grid">{config.fields.map((field) => <label key={field.key} className={field.wide ? "form-full" : ""}>{field.type === "checkbox" ? <span className="admin-checkbox"><input type="checkbox" checked={Boolean(values[field.key])} onChange={(e) => update(field.key, e.target.checked)} />{field.label}</span> : <>{field.label}{field.type === "textarea" ? <textarea required={field.key === "questions"} rows={field.key === "questions" ? 7 : 3} value={String(values[field.key] ?? "")} placeholder={field.placeholder || ""} onChange={(e) => update(field.key, e.target.value)} /> : <input required={field.key === "title" || field.key === "slug" || field.key === "category" || field.key === "subject" || field.key === "full_name" || field.key === "body"} type={field.type || "text"} value={String(values[field.key] ?? "")} placeholder={field.placeholder || ""} onChange={(e) => update(field.key, e.target.value)} />}</>}</label>)}</div>{error && <p className="form-error">{error}</p>}{message && <p className="form-notice">{message}</p>}<button className="button button-primary" disabled={loading}>{loading ? <LoaderCircle size={16} className="spin" /> : <Plus size={16} />} Save record</button></form></details>;
}
