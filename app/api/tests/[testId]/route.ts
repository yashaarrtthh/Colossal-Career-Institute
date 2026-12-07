import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
const answerSchema = z.object({ answers: z.record(z.string(), z.number().int().min(0).max(9)) });
type StoredQuestion = { id: string; prompt: string; options: string[]; marks?: number; correctOptionIndex: number };
export async function GET(_request: Request, { params }: { params: Promise<{ testId: string }> }) {
  const supabase = await createClient(); const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to open this test." }, { status: 401 });
  const { testId } = await params;
  const { data, error } = await supabase.from("tests").select("id, title, description, duration_minutes, questions, published").eq("id", testId).single();
  if (error || !data || !data.published) return NextResponse.json({ error: "This test is not available." }, { status: 404 });
  const questions = (data.questions as StoredQuestion[]).map(({ id, prompt, options, marks }) => ({ id, prompt, options, marks: marks ?? 1 }));
  return NextResponse.json({ test: { id: data.id, title: data.title, description: data.description, duration_minutes: data.duration_minutes, questions } });
}
export async function POST(request: Request, { params }: { params: Promise<{ testId: string }> }) {
  const supabase = await createClient(); const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to submit this test." }, { status: 401 });
  const parsed = answerSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid test answers." }, { status: 400 });
  const { testId } = await params;
  const { data: test, error: testError } = await supabase.from("tests").select("id, questions, published").eq("id", testId).single();
  if (testError || !test || !test.published) return NextResponse.json({ error: "This test is not available." }, { status: 404 });
  const questions = test.questions as StoredQuestion[];
  const maxScore = questions.reduce((sum, question) => sum + (question.marks ?? 1), 0);
  const score = questions.reduce((sum, question) => sum + (parsed.data.answers[question.id] === question.correctOptionIndex ? (question.marks ?? 1) : 0), 0);
  const { error } = await supabase.from("test_attempts").insert({ test_id: test.id, student_id: user.id, answers: parsed.data.answers, score, max_score: maxScore });
  if (error?.code === "23505") return NextResponse.json({ error: "You have already submitted this test." }, { status: 409 });
  if (error) return NextResponse.json({ error: "Could not save your test attempt." }, { status: 500 });
  return NextResponse.json({ ok: true, score, maxScore });
}
