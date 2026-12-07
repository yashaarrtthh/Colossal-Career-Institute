import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
const schema = z.object({ subject: z.string().min(2).max(40), topic: z.string().trim().min(2).max(120), question: z.string().trim().min(5).max(3000) });
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Please sign in to submit a doubt." }, { status: 401 });
    const payload = schema.safeParse(await request.json());
    if (!payload.success) return NextResponse.json({ error: payload.error.issues[0]?.message || "Check your question." }, { status: 400 });
    const { error } = await supabase.from("doubt_tickets").insert({ student_id: user.id, ...payload.data });
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Doubt submission failed:", error);
    return NextResponse.json({ error: "Could not submit your doubt. Please try again." }, { status: 500 });
  }
}
