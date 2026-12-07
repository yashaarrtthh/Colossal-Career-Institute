import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
export const metadata = { title: "Student Login" };
export default function LoginPage() { return <section className="auth-page"><div className="auth-layout"><aside className="auth-aside"><span className="eyebrow eyebrow-light"><i />YOUR LEARNING SPACE</span><div><h2>Keep your learning moving.</h2><p>Access your enrolled courses, learning materials and academic updates from one place.</p></div><span className="auth-aside-foot">COLOSSAL CAREER INSTITUTE · KOTA</span></aside><Suspense><AuthForm mode="login" /></Suspense></div></section>; }
