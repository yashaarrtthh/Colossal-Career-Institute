
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { FileText } from "lucide-react";
import { AdminRecordForm } from "@/components/admin-record-form";
import { AdminRowActions } from "@/components/admin-row-actions";

const sections: Record<string, { title: string; table: string; columns: string[]; description: string }> = {
  enrollments: { title: "Enrollments", table: "enrollments", columns: ["student_id", "course_id", "status", "progress", "created_at"], description: "Link a student account to a course and manage enrolment status." },
  students: { title: "Students", table: "profiles", columns: ["full_name", "email", "phone", "role", "created_at"], description: "Student and administrator profiles. Role changes must be made by a trusted database administrator." },
  courses: { title: "Courses", table: "courses", columns: ["title", "slug", "level", "published", "created_at"], description: "Manage published programmes and course visibility." },
  lectures: { title: "Lectures", table: "lectures", columns: ["title", "starts_at", "duration_minutes", "published", "created_at"], description: "Manage recorded and live lecture links for course learners." },
  faculty: { title: "Faculty", table: "faculty", columns: ["full_name", "subject", "qualification", "experience_years", "published"], description: "Maintain verified faculty profiles and subject information." },
  enquiries: { title: "Admission enquiries", table: "enquiries", columns: ["student_name", "guardian_name", "phone", "target_exam", "learning_mode", "status", "created_at"], description: "Review new enquiries and follow up with students and guardians." },
  materials: { title: "Study materials", table: "study_materials", columns: ["title", "file_type", "published", "created_at"], description: "Published notes, PDFs and downloadable course resources." },
  tests: { title: "Tests", table: "tests", columns: ["title", "duration_minutes", "starts_at", "published"], description: "Assessments, schedules and test visibility." },
  announcements: { title: "Announcements", table: "announcements", columns: ["title", "published", "created_at"], description: "Updates shown to students in the learning portal." },
  doubts: { title: "Student doubts", table: "doubt_tickets", columns: ["subject", "topic", "status", "created_at"], description: "Questions submitted by signed-in students." },
  settings: { title: "Settings", table: "site_settings", columns: ["key", "value", "updated_at"], description: "Manage institute configuration. Keep secrets out of this table and store them only in server environment variables." },
};

function display(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string" && value.includes("T") && !Number.isNaN(Date.parse(value))) {
    return new Date(value).toLocaleString("en-IN");
  }
  return String(value);
}

export default async function AdminSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const config = sections[section];

  if (!config) notFound();

  const { supabase } = await requireAdmin();

  const { data, error } =
    section === "settings"
      ? await supabase.from(config.table).select("*").order("updated_at", { ascending: false }).limit(100)
      : await supabase.from(config.table).select("*").order("created_at", { ascending: false }).limit(100);

  const editableSections = [
    "courses",
    "faculty",
    "lectures",
    "materials",
    "tests",
    "announcements",
    "enrollments",
  ];

  const tableName = section === "materials" ? "study_materials" : config.table;

  return (
    <>
      <div className="portal-heading">
        <div>
          <span className="eyebrow"><i />ADMINISTRATION</span>
          <h1>{config.title}</h1>
          <p>{config.description}</p>
        </div>
      </div>

      {editableSections.includes(section) && (
        <AdminRecordForm section={section} />
      )}

      <div className="portal-card">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", marginBottom: 15 }}>
          <h2 style={{ margin: 0 }}>Latest records</h2>
          <span className="portal-muted">{data?.length ?? 0} shown · max 100</span>
        </div>

        {error ? (
          <p className="portal-alert">
            Could not load records. Check that the database schema has been applied and your admin role is set.
          </p>
        ) : data?.length ? (
          <div style={{ overflowX: "auto" }}>
            <table className="portal-table">
              <thead>
                <tr>
                  {config.columns.map((column) => (
                    <th key={column}>{column.replaceAll("_", " ")}</th>
                  ))}
                  {["enquiries", "courses", "faculty", "lectures", "materials", "tests", "announcements", "doubts"].includes(section) && (
                    <th>Actions</th>
                  )}
                </tr>
              </thead>

              <tbody>
                {data.map((row: Record<string, unknown>, index: number) => (
                  <tr key={String(row.id || index)}>
                    {config.columns.map((column) => (
                      <td key={column}>{display(row[column])}</td>
                    ))}

                    {["enquiries", "courses", "faculty", "lectures", "materials", "tests", "announcements", "doubts"].includes(section) && (
                      <td>
                        <AdminRowActions
                          table={tableName}
                          id={String(row.id)}
                          published={typeof row.published === "boolean" ? row.published : undefined}
                          status={typeof row.status === "string" ? row.status : undefined}
                          test={section === "tests" ? {
                            id: String(row.id),
                            title: String(row.title || "Untitled test"),
                            description: typeof row.description === "string" ? row.description : "",
                            duration_minutes: Number(row.duration_minutes || 60),
                            starts_at: typeof row.starts_at === "string" ? row.starts_at : null,
                            ends_at: typeof row.ends_at === "string" ? row.ends_at : null,
                            published: Boolean(row.published),
                            test_type: row.test_type === "subjective" ? "subjective" : "objective",
                            questions: Array.isArray(row.questions) ? row.questions : [],
                          } : undefined}
                        />
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="portal-empty">
            <FileText size={29} />
            <h3>No records to display</h3>
            <p>Once CCI adds {config.title.toLowerCase()}, they will appear here.</p>
          </div>
        )}
      </div>

      <p className="portal-muted" style={{ marginTop: 13, fontSize: 9 }}>
        Protected administration view.
      </p>
    </>
  );
}
