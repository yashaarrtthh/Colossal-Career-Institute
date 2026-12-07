import type { Metadata } from "next";
import { PublicHero } from "@/components/public-hero";
import { AdmissionForm } from "@/components/admission-form";

export const metadata: Metadata = { title: "Admissions & Enquiry", description: "Enquire about CCI Kota programmes for IIT-JEE, NEET UG and Classes 9–12 Foundation." };
export default function AdmissionsPage() { return <><PublicHero eyebrow="ADMISSIONS AT CCI" title="Your dream college starts with one decision." description="Share a few details and tell us what you're preparing for. The CCI team can help you understand programmes and the next steps." tag="START A CONVERSATION" /><section className="content-section"><div className="container" style={{ maxWidth: 820 }}><div className="admissions-form-panel"><div className="form-panel-heading"><div><span className="eyebrow"><i />ADMISSIONS ENQUIRY</span><h3>Tell us a little about yourself.</h3></div><span className="form-step">CCI · KOTA</span></div><AdmissionForm /></div></div></section></>; }
