import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
export const metadata = { title: "Create Student Account" };
export default function RegisterPage() { return <section className="auth-page"><div className="auth-layout"><aside className="auth-aside"><span className="eyebrow eyebrow-light"><i />START HERE</span><div><h2>Your next chapter begins with a first step.</h2><p>Create your student portal account. Your access to courses and study resources depends on your enrolment and CCI permissions.</p></div><span className="auth-aside-foot">COLOSSAL CAREER INSTITUTE · KOTA</span></aside><Suspense><AuthForm mode="register" /></Suspense></div></section>; }
