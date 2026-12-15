
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import {
  ClipboardCheck,
  Clock3,
  CheckCircle2,
  FileText,
  Trophy,
} from "lucide-react";

type TestRow = {
  id: string;
  title: string;
  test_type: string;
  subject: string | null;
};

type AttemptRow = {
  id: string;
  test_id: string;
  student_id: string;
  score: number | null;
  max_score: number;
  submitted_at: string | null;
  attempt_number: number;
  evaluation_status: "pending" | "evaluated";
};

type StudentProfile = {
  id: string;
  full_name: string | null;
  email: string | null;
};

export default async function EvaluationsPage() {
  const { supabase } = await requireAdmin();

  const [subjectiveTestsResult, objectiveTestsResult] =
    await Promise.all([
      supabase
        .from("tests")
        .select("id, title, test_type, subject")
        .eq("test_type", "subjective"),

      supabase
        .from("tests")
        .select("id, title, test_type, subject")
        .eq("test_type", "objective"),
    ]);

  const errorMessage =
    subjectiveTestsResult.error?.message ||
    objectiveTestsResult.error?.message ||
    "";

  const subjectiveTests: TestRow[] =
    subjectiveTestsResult.data || [];

  const objectiveTests: TestRow[] =
    objectiveTestsResult.data || [];

  let subjectiveAttempts: AttemptRow[] = [];
  let objectiveAttempts: AttemptRow[] = [];
  let profiles: StudentProfile[] = [];

  if (!errorMessage) {
    const subjectiveIds = subjectiveTests.map((test) => test.id);
    const objectiveIds = objectiveTests.map((test) => test.id);

    const [subjectiveResult, objectiveResult] = await Promise.all([
      subjectiveIds.length
        ? supabase
            .from("test_attempts")
            .select(
              "id, test_id, student_id, score, max_score, submitted_at, attempt_number, evaluation_status"
            )
            .in("test_id", subjectiveIds)
            .not("submitted_at", "is", null)
            .order("submitted_at", { ascending: false })
            .limit(100)
        : Promise.resolve({ data: [], error: null }),

      objectiveIds.length
        ? supabase
            .from("test_attempts")
            .select(
              "id, test_id, student_id, score, max_score, submitted_at, attempt_number, evaluation_status"
            )
            .in("test_id", objectiveIds)
            .not("submitted_at", "is", null)
            .order("submitted_at", { ascending: false })
            .limit(200)
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (subjectiveResult.error || objectiveResult.error) {
      console.error(
        "Attempts query error:",
        subjectiveResult.error || objectiveResult.error
      );
    } else {
      subjectiveAttempts =
        (subjectiveResult.data || []) as AttemptRow[];

      objectiveAttempts =
        (objectiveResult.data || []) as AttemptRow[];

      const studentIds = [
        ...new Set(
          [...subjectiveAttempts, ...objectiveAttempts].map(
            (attempt) => attempt.student_id
          )
        ),
      ];

      if (studentIds.length) {
        const { data: profileData, error: profileError } =
          await supabase
            .from("profiles")
            .select("id, full_name, email")
            .in("id", studentIds);

        if (profileError) {
          console.error("Profiles query error:", profileError);
        } else {
          profiles = (profileData || []) as StudentProfile[];
        }
      }
    }
  }

  const getStudent = (studentId: string) =>
    profiles.find((profile) => profile.id === studentId);

  const getTest = (testId: string) =>
    [...subjectiveTests, ...objectiveTests].find(
      (test) => test.id === testId
    );

  const pendingCount = subjectiveAttempts.filter(
    (attempt) => attempt.evaluation_status === "pending"
  ).length;

  const evaluatedCount = subjectiveAttempts.filter(
    (attempt) => attempt.evaluation_status === "evaluated"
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
          <p>
            Review subjective answers and view objective test results.
          </p>
        </div>
      </div>

      {errorMessage ? (
        <div className="portal-alert">
          Could not load tests: {errorMessage}
        </div>
      ) : (
        <>
          {/* SUBJECTIVE EVALUATIONS */}
          <div className="portal-card">
            <h2>Subjective Evaluations</h2>
            <p className="portal-muted">
              Review student answers and publish evaluated results.
            </p>

            <div
              style={{
                display: "flex",
                gap: 12,
                flexWrap: "wrap",
                margin: "20px 0",
              }}
            >
              <div className="portal-stat">
                <ClipboardCheck size={20} />
                <strong>{subjectiveAttempts.length}</strong>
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

            {subjectiveAttempts.length ? (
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
                    {subjectiveAttempts.map((attempt) => {
                      const student = getStudent(attempt.student_id);
                      const test = getTest(attempt.test_id);

                      return (
                        <tr key={attempt.id}>
                          <td>
                            <strong>
                              {student?.full_name || "Student"}
                            </strong>
                            <br />
                            <span className="portal-muted">
                              {student?.email || attempt.student_id}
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

                          <td>Attempt {attempt.attempt_number}</td>

                          <td>
                            {attempt.submitted_at
                              ? new Date(
                                  attempt.submitted_at
                                ).toLocaleString("en-IN")
                              : "—"}
                          </td>

                          <td>
                            {attempt.evaluation_status === "pending" ? (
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
                              href={`/admin/evaluations/${attempt.id}`}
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
                  Student submissions will appear here after they
                  complete a subjective test.
                </p>
              </div>
            )}
          </div>

          {/* OBJECTIVE TEST RESULTS */}
          <div className="portal-card" style={{ marginTop: 24 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                marginBottom: 8,
              }}
            >
              <Trophy size={22} />
              <h2>Objective Test Results</h2>
            </div>

            <p className="portal-muted">
              View automatically evaluated objective test scores
              for all students.
            </p>

            <div
              style={{
                display: "flex",
                gap: 12,
                flexWrap: "wrap",
                margin: "20px 0",
              }}
            >
              <div className="portal-stat">
                <ClipboardCheck size={20} />
                <strong>{objectiveAttempts.length}</strong>
                <span>Total attempts</span>
              </div>

              <div className="portal-stat">
                <CheckCircle2 size={20} />
                <strong>
                  {
                    objectiveAttempts.filter(
                      (attempt) =>
                        attempt.evaluation_status === "evaluated"
                    ).length
                  }
                </strong>
                <span>Evaluated results</span>
              </div>
            </div>

            {objectiveAttempts.length ? (
              <div style={{ overflowX: "auto" }}>
                <table className="portal-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Test</th>
                      <th>Attempt</th>
                      <th>Score</th>
                      <th>Submitted</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {objectiveAttempts.map((attempt) => {
                      const student = getStudent(attempt.student_id);
                      const test = getTest(attempt.test_id);

                      return (
                        <tr key={attempt.id}>
                          <td>
                            <strong>
                              {student?.full_name || "Student"}
                            </strong>
                            <br />
                            <span className="portal-muted">
                              {student?.email || attempt.student_id}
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

                          <td>Attempt {attempt.attempt_number}</td>

                          <td>
                            <strong>
                              {attempt.score ?? "—"} / {attempt.max_score}
                            </strong>
                          </td>

                          <td>
                            {attempt.submitted_at
                              ? new Date(
                                  attempt.submitted_at
                                ).toLocaleString("en-IN")
                              : "—"}
                          </td>

                          <td>
                            {attempt.evaluation_status === "evaluated" ? (
                              <span>
                                <CheckCircle2 size={13} /> Evaluated
                              </span>
                            ) : (
                              <span>
                                <Clock3 size={13} /> Pending
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="portal-empty">
                <Trophy size={30} />
                <h3>No objective results yet</h3>
                <p>
                  Objective test attempts will appear here after
                  students submit their tests.
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}
