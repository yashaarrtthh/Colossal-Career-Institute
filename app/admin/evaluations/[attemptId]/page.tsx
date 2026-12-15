
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { ArrowLeft, ClipboardCheck } from "lucide-react";
import { AdminEvaluationForm } from "@/components/admin-evaluation-form";

type Question = {
  id: string;
  prompt: string;
  options?: string[];
  marks?: number;
};

export default async function EvaluationReviewPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;
  const { supabase } = await requireAdmin();

  const { data: attempt, error } = await supabase
    .from("test_attempts")
    .select(`
      id,
      student_id,
      answers,
      score,
      max_score,
      submitted_at,
      attempt_number,
      evaluation_status,
      question_marks,
      feedback,
      tests!inner (
        title,
        subject,
        test_type,
        questions
      )
    `)
    .eq("id", attemptId)
    .single();

  if (error || !attempt) {
    console.error("ATTEMPT QUERY ERROR:", {
      message: error?.message,
      code: error?.code,
      details: error?.details,
      hint: error?.hint,
    });

    notFound();
  }

  // Fetch student separately instead of joining profiles.
  const { data: student, error: studentError } = await supabase
    .from("profiles")
    .select("full_name, email")
    .eq("id", attempt.student_id)
    .maybeSingle();

  if (studentError) {
    console.error("STUDENT QUERY ERROR:", studentError);
  }

  const test = Array.isArray(attempt.tests)
    ? attempt.tests[0]
    : attempt.tests;

  if (!test) {
    notFound();
  }

  if (test.test_type !== "subjective") {
    notFound();
  }

  const questions = Array.isArray(test.questions)
    ? (test.questions as Question[])
    : [];

  const answers = (
    attempt.answers && typeof attempt.answers === "object"
      ? attempt.answers
      : {}
  ) as Record<string, unknown>;

  const questionMarks = (
    attempt.question_marks &&
    typeof attempt.question_marks === "object"
      ? attempt.question_marks
      : {}
  ) as Record<string, number>;

  return (
    <>
      <div className="portal-heading">
        <div>
          <span className="eyebrow">
            <i />
            TEACHER PANEL
          </span>

          <h1>Evaluate submission</h1>

          <p>
            Review answers and publish the student&apos;s final result.
          </p>
        </div>
      </div>

      <div style={{ marginBottom: 18 }}>
        <Link
          href="/admin/evaluations"
          className="portal-open-test"
        >
          <ArrowLeft size={15} />
          Back to evaluations
        </Link>
      </div>

      <div className="portal-card" style={{ marginBottom: 20 }}>
        <div
          style={{
            display: "flex",
            gap: 14,
            alignItems: "center",
          }}
        >
          <ClipboardCheck size={25} />

          <div>
            <h2 style={{ margin: 0 }}>{test.title}</h2>

            <p
              className="portal-muted"
              style={{ margin: "5px 0 0" }}
            >
              {test.subject || "General"} · Attempt{" "}
              {attempt.attempt_number}
            </p>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 16,
            marginTop: 22,
          }}
        >
          <div>
            <span className="portal-muted">Student</span>

            <p style={{ margin: "5px 0", fontWeight: 600 }}>
              {student?.full_name || "Student"}
            </p>

            <span className="portal-muted">
              {student?.email || attempt.student_id}
            </span>
          </div>

          <div>
            <span className="portal-muted">Submitted</span>

            <p style={{ margin: "5px 0", fontWeight: 600 }}>
              {attempt.submitted_at
                ? new Date(attempt.submitted_at).toLocaleString("en-IN")
                : "—"}
            </p>
          </div>

          <div>
            <span className="portal-muted">
              Evaluation status
            </span>

            <p style={{ margin: "5px 0", fontWeight: 600 }}>
              {attempt.evaluation_status === "evaluated"
                ? "Evaluated"
                : "Pending"}
            </p>
          </div>
        </div>
      </div>

      <AdminEvaluationForm
        attemptId={attempt.id}
        questions={questions}
        answers={answers}
        initialMarks={questionMarks}
        initialFeedback={attempt.feedback || ""}
        initialStatus={attempt.evaluation_status}
      />
    </>
  );
}
