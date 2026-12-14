import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";

const tableSchema = z.enum(["courses", "faculty", "lectures", "study_materials", "tests", "announcements", "enquiries", "enrollments", "doubt_tickets"]);
const bodySchema = z.object({ table: tableSchema, data: z.record(z.string(), z.unknown()), id: z.uuid().optional() });
const allowed: Record<string, string[]> = {
  courses: ["title", "slug", "category", "level", "subjects", "description", "mode", "published"],
  faculty: ["full_name", "subject", "qualification", "experience_years", "bio", "photo_url", "published"],
  lectures: ["course_id", "title", "description", "video_url", "live_url", "starts_at", "duration_minutes", "published"],
  study_materials: ["course_id", "title", "description", "file_url", "storage_path", "file_type", "published"],
  
tests: [
  "course_id",
  "title",
  "description",
  "starts_at",
  "duration_minutes",
  "max_score",
  "questions",
  "published",
  "test_type",
  "exam_type",
  "subject",
  "marking_scheme",
],

  announcements: ["title", "body", "published", "published_at"],
  enquiries: ["status", "assigned_to", "follow_up_at"],
  enrollments: ["student_id", "course_id", "status", "progress"],
  doubt_tickets: ["status", "answer", "assigned_to"],
};

export async function POST(request: Request) {
  try {
    const { supabase } = await requireAdmin();
    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid admin record." }, { status: 400 });
    if (parsed.data.id) return NextResponse.json({ error: "Use PATCH to update an existing record." }, { status: 400 });
    if (["enquiries", "doubt_tickets"].includes(parsed.data.table)) return NextResponse.json({ error: "This record type is created through its dedicated workflow." }, { status: 400 });
    const clean = Object.fromEntries(Object.entries(parsed.data.data).filter(([key]) => allowed[parsed.data.table].includes(key)));
    const { error } = await supabase.from(parsed.data.table).insert(clean);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin record create failed:", error);
    return NextResponse.json({ error: "Admin authentication or database operation failed." }, { status: 401 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { supabase } = await requireAdmin();
    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success || !parsed.data.id) return NextResponse.json({ error: "A valid record ID and update data are required." }, { status: 400 });
    const clean = Object.fromEntries(Object.entries(parsed.data.data).filter(([key]) => allowed[parsed.data.table].includes(key)));
    if (!Object.keys(clean).length) return NextResponse.json({ error: "No permitted fields were supplied." }, { status: 400 });
    const update = parsed.data.table === "enrollments" ? clean : { ...clean, updated_at: new Date().toISOString() };
    const { error } = await supabase.from(parsed.data.table).update(update).eq("id", parsed.data.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin record update failed:", error);
    return NextResponse.json({ error: "Admin authentication or database operation failed." }, { status: 401 });
  }
}
