
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, LoaderCircle, Send } from "lucide-react";

type Question = {
  id: string;
  prompt: string;
  marks?: number;
};

type Props = {
  attemptId: string;
  questions: Question[];
  answers: Record<string, unknown>;
  initialMarks: Record<string, number>;
  initialFeedback: string;
  initialStatus: string;
};

export function AdminEvaluationForm({
  attemptId,
  questions,
  answers,
  initialMarks,
  initialFeedback,
  initialStatus,
}: Props) {
  const router = useRouter();

  const [marks, setMarks] = useState<Record<string, string>>(
    Object.fromEntries(
      questions.map((question) => [
        question.id,
        initialMarks[question.id] !== undefined
          ? String(initialMarks[question.id])
          : "",
      ])
    )
  );

  const [feedback, setFeedback] = useState(initialFeedback);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const totalScore = questions.reduce(
    (sum, question) => sum + (Number(marks[question.id]) || 0),
    0
  );

  const maxScore = questions.reduce(
    (sum, question) => sum + Number(question.marks ?? 1),
    0
  );

  async function publishEvaluation() {
    setError("");
    setSuccess("");

    const incomplete = questions.some(
      (question) =>
        marks[question.id] === "" ||
        !Number.isFinite(Number(marks[question.id]))
    );

    if (incomplete) {
      setError("Please enter marks for every question.");
      return;
    }

    const invalid = questions.some((question) => {
      const value = Number(marks[question.id]);
      return value < 0 || value > Number(question.marks ?? 1);
    });

    if (invalid) {
      setError("Marks cannot be negative or exceed the maximum for a question.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `/api/admin/evaluations/${attemptId}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionMarks: Object.fromEntries(
              questions.map((question) => [
                question.id,
                Number(marks[question.id]),
              ])
            ),
            feedback,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not publish evaluation.");
      }

      setSuccess(`Result published successfully: ${result.score} / ${result.maxScore}`);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="portal-card">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", marginBottom: 22 }}>
        <div>
          <h2 style={{ margin: 0 }}>Question-wise evaluation</h2>
          <p className="portal-muted">
            Award marks for each answer. Maximum score: {maxScore}
          </p>
        </div>

        <div style={{ textAlign: "right" }}>
          <span className="portal-muted">Current total</span>
          <h2 style={{ margin: 0 }}>{totalScore} / {maxScore}</h2>
        </div>
      </div>

      {questions.map((question, index) => {
        const answer = answers[question.id];

        return (
          <div
            key={question.id}
            style={{
              padding: 20,
              marginBottom: 16,
              border: "1px solid var(--portal-border, #e5e7eb)",
              borderRadius: 12,
              background: "#fff",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
              <strong>Question {index + 1}</strong>
              <span className="portal-muted">
                Maximum: {question.marks ?? 1} marks
              </span>
            </div>

            <p style={{ fontWeight: 600, marginTop: 14 }}>
              {question.prompt}
            </p>

            <div
              style={{
                background: "#f6f7fb",
                borderRadius: 8,
                padding: 14,
                marginBottom: 16,
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
              }}
            >
              <span className="portal-muted">Student&apos;s answer</span>
              <p style={{ marginBottom: 0 }}>
                {typeof answer === "string" && answer.trim()
                  ? answer
                  : "No answer submitted."}
              </p>
            </div>

            <label
              htmlFor={`marks-${question.id}`}
              style={{ display: "block", fontWeight: 600, marginBottom: 7 }}
            >
              Awarded marks
            </label>

            <input
              id={`marks-${question.id}`}
              type="number"
              min="0"
              max={question.marks ?? 1}
              step="0.5"
              value={marks[question.id] ?? ""}
              onChange={(event) =>
                setMarks((current) => ({
                  ...current,
                  [question.id]: event.target.value,
                }))
              }
              placeholder={`0 to ${question.marks ?? 1}`}
              style={{
                width: 150,
                padding: "11px 12px",
                border: "1px solid #d5d9e2",
                borderRadius: 8,
              }}
            />
          </div>
        );
      })}

      <div style={{ marginTop: 24 }}>
        <label htmlFor="teacher-feedback" style={{ display: "block", fontWeight: 600, marginBottom: 8 }}>
          Teacher feedback
        </label>

        <textarea
          id="teacher-feedback"
          value={feedback}
          onChange={(event) => setFeedback(event.target.value)}
          rows={4}
          maxLength={5000}
          placeholder="Write feedback for the student..."
          style={{
            width: "100%",
            padding: 14,
            border: "1px solid #d5d9e2",
            borderRadius: 9,
            resize: "vertical",
          }}
        />
      </div>

      {error && <p className="portal-alert">{error}</p>}

      {success && (
        <p style={{ color: "#16834a", display: "flex", gap: 8, alignItems: "center" }}>
          <CheckCircle2 size={17} /> {success}
        </p>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginTop: 20 }}>
        <span className="portal-muted">
          {initialStatus === "evaluated"
            ? "This submission has already been evaluated. You can update it."
            : "The result will become visible to the student after publishing."}
        </span>

        <button
          type="button"
          onClick={publishEvaluation}
          disabled={loading}
          className="portal-open-test"
          style={{
            border: 0,
            cursor: loading ? "wait" : "pointer",
            padding: "12px 18px",
            borderRadius: 8,
          }}
        >
          {loading ? (
            <LoaderCircle size={16} />
          ) : (
            <Send size={16} />
          )}
          {loading ? "Publishing..." : "Publish result"}
        </button>
      </div>
    </div>
  );
}
