
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  Clock3,
  LoaderCircle,
  Send,
} from "lucide-react";

type Question = {
  id: string;
  prompt: string;
  image_url?: string | null;
  options?: string[];
  marks: number;
};

type TestData = {
  id: string;
  title: string;
  description: string;
  duration_minutes: number;
  test_type: "objective" | "subjective";
  exam_type: string;
  subject?: string | null;
  answer_format?: string;
  questions: Question[];
};

type SubmissionResult = {
  score: number | null;
  maxScore: number;
  attemptNumber: number;
  evaluationStatus: "pending" | "evaluated";
};

type Answer = number | string;

export function TestPlayer() {
  const params = useParams<{ testId: string }>();

  const [test, setTest] = useState<TestData | null>(null);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<SubmissionResult | null>(null);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    let active = true;

    fetch(`/api/tests/${params.testId}`)
      .then(async (response) => {
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Could not open test.");
        }

        if (active) {
          setTest(data.test);
          setSeconds(data.test.duration_minutes * 60);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not open test."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [params.testId]);

  const submit = useCallback(async () => {
    if (!test || submitting || done) return;

    setSubmitting(true);
    setError("");

    try {
      const response = await fetch(`/api/tests/${test.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to submit test.");
      }

      setDone({
        score: data.score,
        maxScore: data.maxScore,
        attemptNumber: data.attemptNumber,
        evaluationStatus: data.evaluationStatus,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to submit test."
      );
    } finally {
      setSubmitting(false);
    }
  }, [answers, done, submitting, test]);

  useEffect(() => {
    if (!test || done || loading) return;

    const timer = window.setInterval(() => {
      setSeconds((current) => Math.max(0, current - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [test, done, loading]);

  useEffect(() => {
    if (test && seconds === 0 && !done && !loading) {
      void submit();
    }
  }, [seconds, test, done, loading, submit]);

  if (loading) {
    return (
      <div className="portal-card portal-empty">
        <LoaderCircle className="spin" size={28} />
        <h3>Preparing your test</h3>
        <p>Loading the questions assigned by CCI.</p>
      </div>
    );
  }

  if (error && !test) {
    return (
      <div className="portal-card portal-empty">
        <h3>Test unavailable</h3>
        <p>{error}</p>
        <Link href="/student/tests" className="inline-link">
          Back to tests
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="portal-card portal-empty">
        <span className="success-icon">
          <CheckCircle2 size={27} />
        </span>

        <h3>Test submitted successfully!</h3>

        <p>
          Attempt number: <strong>{done.attemptNumber}</strong>
        </p>

        {done.evaluationStatus === "pending" ? (
          <>
            <p>
              Your answers have been submitted and are waiting for teacher
              evaluation.
            </p>
            <strong>Evaluation pending</strong>
          </>
        ) : (
          <p>
            Your score:{" "}
            <strong>
              {done.score} / {done.maxScore}
            </strong>
          </p>
        )}

        <Link className="button button-primary" href="/student/results">
          View my results
        </Link>
      </div>
    );
  }

  if (!test) return null;

  const answeredCount = test.questions.filter((question) => {
    const answer = answers[question.id];
    return answer !== undefined && answer !== "";
  }).length;

  const mm = Math.floor(seconds / 60).toString().padStart(2, "0");
  const ss = (seconds % 60).toString().padStart(2, "0");

  const isObjective = test.test_type === "objective";

  return (
    <div className="portal-card test-player">
      <div className="test-player-top">
        <div>
          <span className="eyebrow">
            <i />
            ONLINE ASSESSMENT
          </span>

          <h2>{test.title}</h2>
          <p>{test.description}</p>

          {test.subject && <p>Subject: {test.subject}</p>}
        </div>

        <div className="test-timer">
          <Clock3 size={16} />
          {mm}:{ss}
        </div>
      </div>

      <div className="test-progress">
        <span>
          {answeredCount} / {test.questions.length} answered
        </span>

        <div>
          <i
            style={{
              width: `${
                (answeredCount / Math.max(test.questions.length, 1)) * 100
              }%`,
            }}
          />
        </div>
      </div>

      {test.questions.map((question, index) => (
        <section className="test-question" key={question.id}>
          <div className="test-question-heading">
            <span>
              QUESTION {String(index + 1).padStart(2, "0")}
            </span>

            <small>
              {question.marks}{" "}
              {question.marks === 1 ? "mark" : "marks"}
            </small>
          </div>

          {question.prompt && <h3>{question.prompt}</h3>}

          {question.image_url && (
            <div className="test-question-image">
              <img
                src={question.image_url}
                alt={`Question ${index + 1}`}
                style={{
                  display: "block",
                  maxWidth: "100%",
                  width: "auto",
                  maxHeight: "500px",
                  height: "auto",
                  objectFit: "contain",
                  margin: "16px 0",
                  borderRadius: "8px",
                }}
              />
            </div>
          )}

          {isObjective ? (
            <div className="test-options">
              {(question.options ?? []).map((option, optionIndex) => (
                <button
                  type="button"
                  key={optionIndex}
                  className={
                    answers[question.id] === optionIndex ? "selected" : ""
                  }
                  onClick={() =>
                    setAnswers((current) => ({
                      ...current,
                      [question.id]: optionIndex,
                    }))
                  }
                >
                  <span>{String.fromCharCode(65 + optionIndex)}</span>
                  {option}
                </button>
              ))}
            </div>
          ) : (
            <div className="subjective-answer">
              <label htmlFor={`answer-${question.id}`}>
                Your answer
              </label>

              <textarea
                id={`answer-${question.id}`}
                rows={6}
                placeholder="Write your answer here..."
                value={
                  typeof answers[question.id] === "string"
                    ? String(answers[question.id])
                    : ""
                }
                onChange={(e) =>
                  setAnswers((current) => ({
                    ...current,
                    [question.id]: e.target.value,
                  }))
                }
              />

              <small>
                Your answer will be reviewed by your teacher.
              </small>
            </div>
          )}
        </section>
      ))}

      {error && <p className="form-error">{error}</p>}

      <div className="test-submit-row">
        <span>
          {test.questions.length - answeredCount} question(s) unanswered
        </span>

        <button
          className="button button-primary"
          onClick={() => void submit()}
          disabled={submitting}
        >
          {submitting ? (
            <LoaderCircle className="spin" size={16} />
          ) : (
            <Send size={16} />
          )}
          Submit test
        </button>
      </div>
    </div>
  );
}
