
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import {
  ClipboardCheck,
  Clock3,
  CheckCircle2,
  FileText,
} from "lucide-react";

type EvaluationRow = {
  id: string;
  test_id: string;
  student_id: string;
  submitted_at: string | null;
  attempt_number: number;
  evaluation_status: "pending" | "evaluated";
  tests?: { id: string; title: string; subject: string | null };
  profiles?: { id: string; full_name: string | null; email: string | null };
};

export default async function EvaluationsPage() {
  const { supabase } = await requireAdmin();

  // 1. Fetch subjective tests.
  const { data: tests, error: testsError } = await supabase
    .from("tests")
    .select("id, title, test_type, subject")
    .eq("test_type", "subjective");

  let rows: EvaluationRow[] = [];
  let errorMessage = "";

  if (testsError) {
    console.error("Tests query error:", testsError);
    errorMessage = testsError.message;
  } else if (tests?.length) {
    const testIds = tests.map((test) => test.id);

    // 2. Fetch submissions for those tests.
    const { data: attempts, error: attemptsError } = await supabase
      .from("test_attempts")
      .select(
        "id, test_id, student_id, answers, score, max_score, submitted_at, attempt_number, evaluation_status"
      )
      .in("test_id", testIds)
      .eq("status", "submitted")
      .not("submitted_at", "is", null)
      .order("submitted_at", { ascending: false })
      .limit(100);

    if (attemptsError) {
      console.error("Attempts query error:", attemptsError);
      errorMessage = attemptsError.message;
    } else if (attempts?.length) {
      // 3. Fetch student profiles separately.
      const studentIds = [
        ...new Set(attempts.map((attempt) => attempt.student_id)),
      ];

      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", studentIds);

      if (profilesError) {
        console.error("Profiles query error:", profilesError);
        errorMessage = profilesError.message;
      } else {
        // 4. Combine the records.
        rows = attempts.map((attempt): EvaluationRow => ({
          ...attempt,
          tests: tests.find((test) => test.id === attempt.test_id),
          profiles: profiles?.find(
            (profile) => profile.id === attempt.student_id
          ),
        }));
      }
    }
  }

  const pendingCount = rows.filter(
    (row) => row.evaluation_status === "pending"
  ).length;

  const evaluatedCount = rows.filter(
    (row) => row.evaluation_status === "evaluated"
  ).length;

  return (
    <>
      <div className="portal-heading">
        <div>
          <span className="eyebrow">
            <i />
            TEACHER PANEL
          </span>
          <h1>Test Evaluations</h1>
          <p>Review subjective answers and publish student results.</p>
        </div>
      </div>

      <div className="portal-card">
        <div
          style={{
            display: "flex",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 22,
          }}
        >
          <div className="portal-stat">
            <ClipboardCheck size={20} />
            <strong>{rows.length}</strong>
            <span>Total submissions</span>
          </div>

          <div className="portal-stat">
            <Clock3 size={20} />
            <strong>{pendingCount}</strong>
            <span>Pending evaluation</span>
          </div>

          <div className="portal-stat">
            <CheckCircle2 size={20} />
            <strong>{evaluatedCount}</strong>
            <span>Evaluated</span>
          </div>
        </div>

        {errorMessage ? (
          <div className="portal-alert">
            Could not load submissions: {errorMessage}
          </div>
        ) : rows.length ? (
          <div style={{ overflowX: "auto" }}>
            <table className="portal-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Test</th>
                  <th>Attempt</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {rows.map((row) => {
                  const student = row.profiles;
                  const test = row.tests;

                  return (
                    <tr key={row.id}>
                      <td>
                        <strong>
                          {student?.full_name || "Student"}
                        </strong>
                        <br />
                        <span className="portal-muted">
                          {student?.email || row.student_id}
                        </span>
                      </td>

                      <td>
                        <strong>
                          {test?.title || "Untitled test"}
                        </strong>
                        <br />
                        <span className="portal-muted">
                          {test?.subject || "General"}
                        </span>
                      </td>

                      <td>Attempt {row.attempt_number}</td>

                      <td>
                        {row.submitted_at
                          ? new Date(row.submitted_at).toLocaleString(
                              "en-IN"
                            )
                          : "—"}
                      </td>

                      <td>
                        {row.evaluation_status === "pending" ? (
                          <span>
                            <Clock3 size={13} /> Pending
                          </span>
                        ) : (
                          <span>
                            <CheckCircle2 size={13} /> Evaluated
                          </span>
                        )}
                      </td>

                      <td>
                        <Link
                          className="portal-open-test"
                          href={`/admin/evaluations/${row.id}`}
                        >
                          Review <FileText size={14} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="portal-empty">
            <ClipboardCheck size={30} />
            <h3>No subjective submissions yet</h3>
            <p>
              Student submissions will appear here after they complete
              a subjective test.
            </p>
          </div>
        )}
      </div>
    </>
  );
}
