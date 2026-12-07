import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
export const metadata = { title: "Choose a New Password" };
export default function ResetPasswordPage() { return <section className="auth-page"><div className="auth-layout"><aside className="auth-aside"><span className="eyebrow eyebrow-light"><i />ACCOUNT SUPPORT</span><div><h2>A fresh start, with a secure sign-in.</h2><p>Choose a new password to continue to your CCI student portal.</p></div><span className="auth-aside-foot">COLOSSAL CAREER INSTITUTE · KOTA</span></aside><Suspense><AuthForm mode="reset" /></Suspense></div></section>; }
