import { NextResponse } from "next/server";
import { enquirySchema } from "@/lib/validations";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const parsed = enquirySchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Please check the form and try again." }, { status: 400 });
    }
    const data = parsed.data;
    // Quietly accept bot honeypots without persisting their contents.
    if (data.website) return NextResponse.json({ ok: true, mode: "demo" });

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !(process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)) {
      return NextResponse.json({ ok: true, mode: "demo" });
    }

    const supabase = createAdminClient();
    const { error } = await supabase.from("enquiries").insert({
      submission_id: data.submissionId,
      student_name: data.studentName,
      guardian_name: data.guardianName,
      phone: data.phone,
      email: data.email || null,
      class_level: data.classLevel,
      target_exam: data.targetExam,
      learning_mode: data.learningMode,
      message: data.message,
      status: "new",
    });
    if (error?.code === "23505") return NextResponse.json({ ok: true, mode: "success", duplicate: true });
    if (error) throw error;
    return NextResponse.json({ ok: true, mode: "success" });
  } catch (error) {
    console.error("Enquiry submission failed:", error);
    return NextResponse.json({ error: "We couldn't submit your enquiry right now. Please call +91 82792 92517." }, { status: 500 });
  }
}
