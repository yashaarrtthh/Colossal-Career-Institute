import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);
const validImagePath = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:jpg|png|webp)$/i;

export async function POST(request: Request) {
  try {
    const { supabase, user } = await requireAdmin();
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File) || !allowed.has(file.type) || file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "Upload a JPEG, PNG, or WebP image up to 5 MB." }, { status: 400 });
    }
    const extension = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1];
    const path = `${user.id}/${crypto.randomUUID()}.${extension}`;
    const { error } = await supabase.storage.from("cci-test-images").upload(path, file, { contentType: file.type, upsert: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ path });
  } catch (error) {
    console.error("Test image upload failed", error);
    return NextResponse.json({ error: "Could not upload test image." }, { status: 401 });
  }
}

export async function GET(request: Request) {
  try {
    const { supabase } = await requireAdmin();
    const path = new URL(request.url).searchParams.get("path");
    if (!path || !validImagePath.test(path)) return NextResponse.json({ error: "A valid image path is required." }, { status: 400 });
    const { data, error } = await supabase.storage.from("cci-test-images").createSignedUrl(path, 3600);
    if (error || !data) return NextResponse.json({ error: error?.message || "Could not preview image." }, { status: 400 });
    return NextResponse.json({ url: data.signedUrl });
  } catch { return NextResponse.json({ error: "Could not preview image." }, { status: 401 }); }
}

export async function DELETE(request: Request) {
  try {
    const { supabase } = await requireAdmin();
    const body = await request.json();
    const path = typeof body.path === "string" ? body.path : "";
    if (!validImagePath.test(path)) {
      return NextResponse.json({ error: "Invalid image path." }, { status: 400 });
    }

    // requireAdmin() authenticates the caller; Supabase Storage RLS additionally
    // requires the caller to satisfy public.is_admin() for this private bucket.
    // The path format is restricted to the UUID-based upload layout above.
    const { error } = await supabase.storage.from("cci-test-images").remove([path]);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "Could not remove image." }, { status: 401 }); }
}
