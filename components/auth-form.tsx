"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, ArrowUpRight, LoaderCircle, ShieldCheck } from "lucide-react";

type Mode = "login" | "register" | "forgot" | "reset";
export function AuthForm({ mode }: { mode: Mode }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const search = useSearchParams();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage(""); setLoading(true);
    try {
      const supabase = createClient();
      if (mode === "login") {
        const { data: signInData, error: authError } =
  await supabase.auth.signInWithPassword({ email, password });

if (authError) throw authError;

const user = signInData.user;

const { data: profile, error: profileError } = await supabase
  .from("profiles")
  .select("role")
  .eq("id", user.id)
  .single();

if (profileError) throw profileError;
console.log("CCI LOGIN DEBUG:", {
  userId: user.id,
  profileRole: profile?.role,
  requestedNext: search.get("next"),
});

const requestedNext = search.get("next");

const safeNext =
  requestedNext?.startsWith("/") && !requestedNext.startsWith("//")
    ? requestedNext
    : null;

const destination =
  profile.role === "admin"
    ? safeNext?.startsWith("/admin")
      ? safeNext
      : "/admin/dashboard"
    : safeNext?.startsWith("/student")
      ? safeNext
      : "/student/dashboard";

router.replace(destination);
router.refresh();
      } else if (mode === "register") {
        const redirectTo = `${window.location.origin}/auth/callback?next=/student/dashboard`;
        const { error: authError } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName }, emailRedirectTo: redirectTo } });
        if (authError) throw authError;
        setMessage("Your account request is created. Check your email to confirm it before signing in.");
      } else if (mode === "forgot") {
        const redirectTo = `${window.location.origin}/auth/callback?next=/reset-password`;
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
        if (authError) throw authError;
        setMessage("When an account matches this email, Supabase will send a password reset link.");
      } else {
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) throw authError;
        setMessage("Your password has been updated. You can continue to your student dashboard.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally { setLoading(false); }
  }

  const title = mode === "login" ? "Welcome back." : mode === "register" ? "Start your CCI journey." : mode === "reset" ? "Choose a new password." : "Reset your password.";
  const subtitle = mode === "login" ? "Sign in to continue learning." : mode === "register" ? "Create your student portal account." : mode === "reset" ? "Set a new password for your student account." : "We’ll send a secure reset link to your email.";

  return <div className="auth-card">
    <div className="auth-card-top"><span className="auth-icon"><ShieldCheck size={21} /></span><span className="auth-label">CCI STUDENT PORTAL</span></div>
    <h1>{title}</h1><p className="auth-subtitle">{subtitle}</p>
    <form onSubmit={submit} className="auth-form">
      {mode !== "reset" && mode === "register" && <label>Full name<input required minLength={2} value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Enter your full name" /></label>}
      {mode !== "reset" && <label>Email address<input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>}
      {mode !== "forgot" && <label>Password<input required type="password" minLength={mode === "register" || mode === "reset" ? 8 : 1} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === "register" ? "At least 8 characters" : "Enter your password"} /></label>}
      {error && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-notice" role="status">{message}</p>}
      <button className="button button-primary auth-submit" disabled={loading}>{loading ? <><LoaderCircle size={17} className="spin" /> Please wait…</> : <>{mode === "login" ? "Sign in" : mode === "register" ? "Create account" : mode === "reset" ? "Update password" : "Send reset link"} <ArrowUpRight size={17} /></>}</button>
    </form>
    <div className="auth-links">
      {mode === "login" && <><Link href="/forgot-password">Forgot password?</Link><span>New to CCI? <Link href="/register">Create an account</Link></span></>}
      {mode === "register" && <span>Already have an account? <Link href="/login">Sign in</Link></span>}
      {(mode === "forgot" || mode === "reset") && <Link href="/login"><ArrowLeft size={14} /> Back to sign in</Link>}
    </div>
    <p className="auth-footnote">Your learning account is protected by Supabase authentication.</p>
  </div>;
}
