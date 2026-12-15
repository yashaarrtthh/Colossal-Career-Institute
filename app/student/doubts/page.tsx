import { requireUser } from "@/lib/auth";
import { StudentDoubtForm } from "@/components/student-doubt-form";
import { MessageSquareText } from "lucide-react";
export const metadata = { title: "Ask a Doubt" };
export default async function DoubtsPage() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase.from("doubt_tickets").select("id, subject, topic, question, status, created_at").eq("student_id", user.id).order("created_at", { ascending: false }).limit(20);
  return <><div className="portal-heading"><div><span className="eyebrow"><i />LEARNING SUPPORT</span><h1>Ask a doubt</h1><p>Tell us where you&apos;re stuck and what you&apos;ve tried so far.</p></div></div><div className="two-col-content doubt-grid"><div className="portal-card"><h2>Submit a question</h2><StudentDoubtForm /></div><div className="portal-card"><h2>Your recent doubts</h2>{data?.length ? <div className="portal-list">{data.map((item) => <div className="portal-list-item" key={item.id}><div><strong>{item.topic}</strong><br /><span>{item.subject} · {item.question.slice(0, 80)}</span></div><span>{item.status}</span></div>)}</div> : <div className="portal-empty"><MessageSquareText size={25} /><h3>No questions yet</h3><p>Your submitted doubts and their status will appear here.</p></div>}</div></div></>;
}
