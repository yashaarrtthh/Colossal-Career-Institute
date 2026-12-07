"use client";
import { FormEvent, useState } from "react";
import { LoaderCircle, Send, CheckCircle2 } from "lucide-react";
export function StudentDoubtForm() {
  const [subject, setSubject] = useState("Physics"); const [topic, setTopic] = useState(""); const [question, setQuestion] = useState(""); const [state, setState] = useState("idle"); const [error, setError] = useState("");
  async function submit(e: FormEvent) { e.preventDefault(); setState("loading"); setError(""); try { const res = await fetch("/api/doubts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subject, topic, question }) }); const data = await res.json(); if (!res.ok) throw new Error(data.error || "Could not submit doubt"); setState("success"); setTopic(""); setQuestion(""); } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong."); setState("error"); } }
  if (state === "success") return <div className="form-success"><span className="success-icon"><CheckCircle2 size={26} /></span><h3>Your doubt has been submitted.</h3><p>It is now available to the CCI team in the student doubt queue.</p><button className="button button-outline" onClick={() => setState("idle")}>Submit another doubt</button></div>;
  return <form className="auth-form" onSubmit={submit}>
    <label>Subject<select value={subject} onChange={(e) => setSubject(e.target.value)}><option>Physics</option><option>Chemistry</option><option>Mathematics</option><option>Biology</option><option>Other</option></select></label>
    <label>Topic<input required value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Laws of motion" /></label>
    <label>Your question<textarea required rows={5} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Explain where you are stuck…" /></label>
    {error && <p className="form-error">{error}</p>}<button className="button button-primary" disabled={state === "loading"}>{state === "loading" ? <LoaderCircle className="spin" size={16} /> : <Send size={16} />} Submit doubt</button>
  </form>;
}
