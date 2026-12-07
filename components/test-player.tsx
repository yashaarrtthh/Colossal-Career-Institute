"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2, Clock3, LoaderCircle, Send } from "lucide-react";

type Question = { id: string; prompt: string; options: string[]; marks: number };
type TestData = { id: string; title: string; description: string; duration_minutes: number; questions: Question[] };

export function TestPlayer() {
  const params = useParams<{ testId: string }>();
  const [test, setTest] = useState<TestData | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ score: number; maxScore: number } | null>(null);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    fetch(`/api/tests/${params.testId}`).then(async (r) => { const data = await r.json(); if (!r.ok) throw new Error(data.error || "Could not open test"); setTest(data.test); setSeconds(data.test.duration_minutes * 60); }).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [params.testId]);

  const submit = useCallback(async () => {
    if (!test || submitting || done) return;
    setSubmitting(true); setError("");
    try {
      const response = await fetch(`/api/tests/${test.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Unable to submit test.");
      setDone({ score: data.score, maxScore: data.maxScore });
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to submit test."); }
    finally { setSubmitting(false); }
  }, [answers, done, submitting, test]);

  useEffect(() => {
    if (!test || done || loading) return;
    const timer = window.setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [test, done, loading]);
  useEffect(() => { if (test && seconds === 0 && !done && !loading) void submit(); }, [seconds, test, done, loading, submit]);

  if (loading) return <div className="portal-card portal-empty"><LoaderCircle className="spin" size={28} /><h3>Preparing your test</h3><p>Loading the questions assigned by CCI.</p></div>;
  if (error && !test) return <div className="portal-card portal-empty"><h3>Test unavailable</h3><p>{error}</p><Link href="/student/tests" className="inline-link">Back to tests</Link></div>;
  if (done) return <div className="portal-card portal-empty"><span className="success-icon"><CheckCircle2 size={27} /></span><h3>Test submitted successfully.</h3><p>Your score: <strong>{done.score} / {done.maxScore}</strong>. Your attempt has been recorded.</p><Link className="button button-primary" href="/student/results">View my results</Link></div>;
  if (!test) return null;
  const mm = Math.floor(seconds / 60).toString().padStart(2, "0"); const ss = (seconds % 60).toString().padStart(2, "0");
  return <div className="portal-card test-player"><div className="test-player-top"><div><span className="eyebrow"><i />ONLINE ASSESSMENT</span><h2>{test.title}</h2><p>{test.description}</p></div><div className="test-timer"><Clock3 size={16} />{mm}:{ss}</div></div>
    <div className="test-progress"><span>{Object.keys(answers).length} / {test.questions.length} answered</span><div><i style={{ width: `${(Object.keys(answers).length / Math.max(test.questions.length, 1)) * 100}%` }} /></div></div>
    {test.questions.map((q, index) => <section className="test-question" key={q.id}><div className="test-question-heading"><span>QUESTION {String(index + 1).padStart(2, "0")}</span><small>{q.marks} {q.marks === 1 ? "mark" : "marks"}</small></div><h3>{q.prompt}</h3><div className="test-options">{q.options.map((option, optionIndex) => <button type="button" key={optionIndex} className={answers[q.id] === optionIndex ? "selected" : ""} onClick={() => setAnswers((current) => ({ ...current, [q.id]: optionIndex }))}><span>{String.fromCharCode(65 + optionIndex)}</span>{option}</button>)}</div></section>)}
    {error && <p className="form-error">{error}</p>}<div className="test-submit-row"><span>{test.questions.length - Object.keys(answers).length} question(s) unanswered</span><button className="button button-primary" onClick={() => void submit()} disabled={submitting}>{submitting ? <LoaderCircle className="spin" size={16} /> : <Send size={16} />} Submit test</button></div>
  </div>;
}
