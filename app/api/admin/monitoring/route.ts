import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try {
    const { supabase } = await requireAdmin();
    const { data: attempts, error } = await supabase.from("test_attempts").select("id,test_id,student_id,status,started_at,deadline_at,last_activity_at,submitted_at,automatic_submission,violation_count,tests(title),profiles(full_name,email)").order("last_activity_at", { ascending: false }).limit(200);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    const ids = (attempts ?? []).map((attempt) => attempt.id);
    const { data: logs, error: logError } = ids.length ? await supabase.from("test_activity_logs").select("attempt_id,event_type,metadata,created_at").in("attempt_id", ids).order("created_at", { ascending: false }).limit(1000) : { data: [], error: null };
    if (logError) return NextResponse.json({ error: logError.message }, { status: 400 });
    return NextResponse.json({ serverNow: new Date().toISOString(), attempts: (attempts ?? []).map((attempt) => ({ ...attempt, logs: (logs ?? []).filter((log) => log.attempt_id === attempt.id).slice(0, 20) })) });
  } catch { return NextResponse.json({ error: "You are not authorised to monitor examinations." }, { status: 403 }); }
}
