import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
export const metadata = { title: "Reset Password" };
export default function ForgotPasswordPage() { return <section className="auth-page"><div className="auth-layout"><aside className="auth-aside"><span className="eyebrow eyebrow-light"><i />ACCOUNT SUPPORT</span><div><h2>Let&apos;s get you back to learning.</h2><p>Use the email associated with your student portal account to request a password reset.</p></div><span className="auth-aside-foot">COLOSSAL CAREER INSTITUTE · KOTA</span></aside><Suspense><AuthForm mode="forgot" /></Suspense></div></section>; }
