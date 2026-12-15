"use client";

import { FormEvent, useRef, useState } from "react";
import { ArrowUpRight, CheckCircle2, LoaderCircle, MessageCircle } from "lucide-react";

const initial = {
  studentName: "", guardianName: "", phone: "", email: "", classLevel: "11", targetExam: "JEE Main & Advanced", learningMode: "Offline", message: "", website: "",
};

export function AdmissionForm({ compact = false }: { compact?: boolean }) {
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "demo" | "error">("idle");
  const [error, setError] = useState("");
  const submissionId = useRef<string | null>(null);
  const update = (key: keyof typeof initial, value: string) => { submissionId.current = null; setForm((current) => ({ ...current, [key]: value })); };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("loading"); setError("");
    try {
      const response = await fetch("/api/enquiries", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, submissionId: submissionId.current || (submissionId.current = crypto.randomUUID()) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "We could not submit your enquiry. Please try again.");
      setStatus(data.mode === "demo" ? "demo" : "success");
      submissionId.current = null;
      setForm(initial);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please call the institute.");
      setStatus("error");
    }
  }

  if (status === "success" || status === "demo") return <div className="form-success">
    <span className="success-icon"><CheckCircle2 size={28} /></span>
    <h3>{status === "success" ? "Your enquiry is with CCI." : "Demo submission received."}</h3>
    <p>{status === "success" ? "Thank you. The institute team can now follow up using the contact details you provided." : "The form flow is working, but Supabase is not connected yet. Add your project keys to enable permanent enquiry storage."}</p>
    <button className="button button-outline" onClick={() => setStatus("idle")}>Send another enquiry</button>
  </div>;

  return <form className={`admission-form ${compact ? "form-compact" : ""}`} onSubmit={submit}>
    <div className="form-grid">
      <label>Student name <input required minLength={2} value={form.studentName} onChange={(e) => update("studentName", e.target.value)} placeholder="Your full name" /></label>
      <label>Parent / guardian <input required minLength={2} value={form.guardianName} onChange={(e) => update("guardianName", e.target.value)} placeholder="Parent or guardian name" /></label>
      <label>Mobile number <input required inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} value={form.phone} onChange={(e) => update("phone", e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="10-digit mobile number" /></label>
      <label>Email <input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="you@example.com" /></label>
      <label>Current class <select value={form.classLevel} onChange={(e) => update("classLevel", e.target.value)}><option value="9">Class 9</option><option value="10">Class 10</option><option value="11">Class 11</option><option value="12">Class 12</option><option value="Other">Other</option></select></label>
      <label>Target exam / goal <select value={form.targetExam} onChange={(e) => update("targetExam", e.target.value)}><option>JEE Main & Advanced</option><option>NEET UG</option><option>Foundation</option><option>School academics</option><option>Not sure yet</option></select></label>
      <label className="form-full">Preferred learning mode <select value={form.learningMode} onChange={(e) => update("learningMode", e.target.value)}><option>Offline</option><option>Online</option><option>Either / need guidance</option></select></label>
      <label className="form-full">Anything you&apos;d like us to know? <textarea rows={compact ? 3 : 4} value={form.message} onChange={(e) => update("message", e.target.value)} placeholder="Share your questions, preferred timing or learning goals…" /></label>
      <label className="honeypot" aria-hidden="true">Website <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => update("website", e.target.value)} /></label>
    </div>
    {status === "error" && <p className="form-error" role="alert">{error}</p>}
    <div className="form-submit-row"><p>By submitting, you agree that CCI may contact you about courses and admissions.</p><button className="button button-primary" type="submit" disabled={status === "loading"}>{status === "loading" ? <><LoaderCircle size={17} className="spin" /> Sending…</> : <>Submit enquiry <ArrowUpRight size={17} /></>}</button></div>
    <a className="form-whatsapp" href="https://wa.me/918279292517?text=Hello%20CCI%2C%20I%20would%20like%20to%20know%20about%20admissions." target="_blank" rel="noreferrer"><MessageCircle size={16} /> Prefer WhatsApp? Chat with CCI</a>
  </form>;
}
