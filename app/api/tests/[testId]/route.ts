
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const answerSchema = z.object({
  answers: z.record(z.string(), z.unknown()),
});

type StoredQuestion = {
  id: string;
  prompt: string;
  options?: string[];
  marks?: number;
  correctOptionIndex?: number;
  image_path?: string;
};

type MarkingScheme = {
  positive_marks?: number;
  negative_marks?: number;
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ testId: string }> }
) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Sign in to open this test." },
      { status: 401 }
    );
  }

  const { testId } = await params;

  const { data, error } = await supabase
    .from("tests")
    .select(
      "id, title, description, duration_minutes, questions, published, test_type, exam_type, subject, answer_format, marking_scheme"
    )
    .eq("id", testId)
    .single();

  if (error || !data || !data.published) {
    return NextResponse.json(
      { error: "This test is not available." },
      { status: 404 }
    );
  }

  const questions = Array.isArray(data.questions)
    ? (data.questions as StoredQuestion[])
    : [];

  // Generate short-lived URLs for images in the private bucket.
  const safeQuestions = await Promise.all(
    questions.map(async (question) => {
      let image_url: string | null = null;

      if (question.image_path) {
        const { data: imageData, error: imageError } =
          await supabase.storage
            .from("cci-test-images")
            .createSignedUrl(question.image_path, 3600);

        if (imageError) {
          console.error("Question image URL failed:", imageError.message);
        } else {
          image_url = imageData?.signedUrl ?? null;
        }
      }

      return {
        id: question.id,
        prompt: question.prompt,
        image_url: image_url,
        options:
          data.test_type === "objective"
            ? question.options ?? []
            : undefined,
        marks: question.marks ?? 1,
      };
    })
  );

  return NextResponse.json({
    test: {
      id: data.id,
      title: data.title,
      description: data.description,
      duration_minutes: data.duration_minutes,
      test_type: data.test_type,
      exam_type: data.exam_type,
      subject: data.subject,
      answer_format: data.answer_format ?? "text",
      questions: safeQuestions,
    },
  });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ testId: string }> }
) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Sign in to submit this test." },
      { status: 401 }
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }

  const parsed = answerSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid test answers." },
      { status: 400 }
    );
  }

  const { testId } = await params;

  const { data: test, error: testError } = await supabase
    .from("tests")
    .select("id, questions, published, test_type, marking_scheme, max_score")
    .eq("id", testId)
    .single();

  if (testError || !test || !test.published) {
    return NextResponse.json(
      { error: "This test is not available." },
      { status: 404 }
    );
  }

  const questions = Array.isArray(test.questions)
    ? (test.questions as StoredQuestion[])
    : [];

  if (!questions.length) {
    return NextResponse.json(
      { error: "This test has no questions." },
      { status: 400 }
    );
  }

  const answers = parsed.data.answers;
  const questionIds = new Set(questions.map((question) => question.id));

  if (Object.keys(answers).some((id) => !questionIds.has(id))) {
    return NextResponse.json(
      { error: "Some submitted answers are invalid." },
      { status: 400 }
    );
  }

  const isObjective = test.test_type === "objective";
  const scheme = (test.marking_scheme ?? {}) as MarkingScheme;

  const negativeMarks = Math.max(
    0,
    Number(scheme.negative_marks ?? 0)
  );

  const maxScore = questions.reduce(
    (sum, question) => sum + Number(question.marks ?? 1),
    0
  );

  let score = 0;

  if (isObjective) {
    for (const question of questions) {
      const answer = answers[question.id];

      if (answer === undefined || answer === null || answer === "") {
        continue;
      }

      if (
        typeof answer !== "number" ||
        !Number.isInteger(answer) ||
        answer < 0 ||
        answer >= (question.options?.length ?? 0)
      ) {
        return NextResponse.json(
          { error: `Invalid answer for question ${question.id}.` },
          { status: 400 }
        );
      }

      if (
        !Number.isInteger(question.correctOptionIndex) ||
        question.correctOptionIndex === undefined
      ) {
        return NextResponse.json(
          { error: "Test answer key is incorrectly configured." },
          { status: 500 }
        );
      }

      const marks = Number(question.marks ?? 1);

      if (answer === question.correctOptionIndex) {
        score += marks;
      } else {
        score -= negativeMarks;
      }
    }
  } else {
    for (const [questionId, answer] of Object.entries(answers)) {
      if (typeof answer !== "string") {
        return NextResponse.json(
          { error: `Invalid subjective answer for ${questionId}.` },
          { status: 400 }
        );
      }
    }
  }

  const { count, error: countError } = await supabase
    .from("test_attempts")
    .select("id", { count: "exact", head: true })
    .eq("test_id", test.id)
    .eq("student_id", user.id);

  if (countError) {
    return NextResponse.json(
      { error: "Could not check previous attempts." },
      { status: 500 }
    );
  }

  const attemptNumber = (count ?? 0) + 1;

  const { data: attempt, error } = await supabase
    .from("test_attempts")
    .insert({
      test_id: test.id,
      student_id: user.id,
      answers,
      score: isObjective ? score : null,
      max_score: maxScore,
      attempt_number: attemptNumber,
      evaluation_status: isObjective ? "evaluated" : "pending",
    })
    .select("id")
    .single();

  if (error) {
    console.error("Test submission failed:", error);

    return NextResponse.json(
      { error: "Could not save your test attempt." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    attemptId: attempt.id,
    attemptNumber,
    evaluationStatus: isObjective ? "evaluated" : "pending",
    score: isObjective ? score : null,
    maxScore,
  });
}
