
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { z } from "zod";

const schema = z.object({
  questionMarks: z.record(z.string(), z.number().finite().min(0)),
  feedback: z.string().max(5000).default(""),
});

type Question = {
  id: string;
  prompt: string;
  marks?: number;
};

export async function POST(
  request: Request,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { supabase } = await requireAdmin();
    const { attemptId } = await params;

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter valid marks and feedback." },
        { status: 400 }
      );
    }

    const { data: attempt, error: fetchError } = await supabase
      .from("test_attempts")
      .select(`
        id,
        test_id,
        status,
        submitted_at,
        tests!inner (
          questions,
          test_type
        )
      `)
      .eq("id", attemptId)
      .single();

    if (fetchError || !attempt) {
      return NextResponse.json(
        { error: "Submission not found." },
        { status: 404 }
      );
    }

    const test = Array.isArray(attempt.tests)
      ? attempt.tests[0]
      : attempt.tests;

    if (!test || test.test_type !== "subjective") {
      return NextResponse.json(
        { error: "Only subjective submissions can be evaluated here." },
        { status: 400 }
      );
    }

    if (attempt.status !== "submitted" || !attempt.submitted_at) {
      return NextResponse.json(
        { error: "Only submitted subjective attempts can be evaluated." },
        { status: 409 }
      );
    }

    const questions = Array.isArray(test.questions)
      ? (test.questions as Question[])
      : [];

    if (!questions.length) {
      return NextResponse.json(
        { error: "No questions were found for this test." },
        { status: 400 }
      );
    }

    const submittedMarks = parsed.data.questionMarks;
    const validIds = new Set(questions.map((question) => question.id));

    if (Object.keys(submittedMarks).length !== questions.length ||
        questions.some((question) => !(question.id in submittedMarks)) ||
        Object.keys(submittedMarks).some((id) => !validIds.has(id))) {
      return NextResponse.json(
        { error: "Marks must be entered for every question." },
        { status: 400 }
      );
    }

    let totalScore = 0;
    const questionMarks: Record<string, number> = {};

    for (const question of questions) {
      const awarded = submittedMarks[question.id];
      const maximum = Number(question.marks ?? 1);

      if (!Number.isFinite(maximum) || maximum < 0 || awarded > maximum) {
        return NextResponse.json(
          { error: `Marks for a question cannot exceed ${maximum}.` },
          { status: 400 }
        );
      }

      questionMarks[question.id] = awarded;
      totalScore += awarded;
    }

    const { error: updateError } = await supabase
      .from("test_attempts")
      .update({
        question_marks: questionMarks,
        score: totalScore,
        evaluation_status: "evaluated",
        feedback: parsed.data.feedback,
        evaluated_at: new Date().toISOString(),
      })
      .eq("id", attemptId);

    if (updateError) {
      console.error("Evaluation update failed:", updateError);
      return NextResponse.json(
        { error: "Could not save the evaluation. Please check database permissions." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      score: totalScore,
      maxScore: questions.reduce(
        (sum, question) => sum + Number(question.marks ?? 1),
        0
      ),
    });
  } catch (error) {
    console.error("Evaluation API error:", error);
    return NextResponse.json(
      { error: "You are not authorised to evaluate this submission." },
      { status: 403 }
    );
  }
}
