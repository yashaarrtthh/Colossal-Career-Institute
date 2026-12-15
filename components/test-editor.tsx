
"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, Save, Trash2, Plus, X } from "lucide-react";

type Question = {
  id: string;
  prompt: string;
  options?: string[];
  correctOptionIndex?: number;
  marks?: number;
  image_path?: string;
};

type EditableTest = {
  id: string;
  title: string;
  description?: string | null;
  duration_minutes: number;
  starts_at?: string | null;
  ends_at?: string | null;
  published: boolean;
  test_type: "objective" | "subjective";
  questions: Question[];
};

function local(value?: string | null) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const pad = (part: number) => String(part).padStart(2, "0");

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function TestEditor({ initial }: { initial: EditableTest }) {
  const [test, setTest] = useState(initial);
  const [questions, setQuestions] = useState(initial.questions ?? []);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [removedPaths, setRemovedPaths] = useState<string[]>([]);

  // Load existing question image previews
  useEffect(() => {
    for (const question of questions) {
      if (question.image_path && !previews[question.image_path]) {
        fetch(
          `/api/admin/test-images?path=${encodeURIComponent(
            question.image_path
          )}`
        )
          .then((response) => response.json())
          .then((data) => {
            if (data.url) {
              setPreviews((current) => ({
                ...current,
                [question.image_path!]: data.url,
              }));
            }
          })
          .catch(() => undefined);
      }
    }
  }, [questions, previews]);

  // Open this test editor when its Edit button is clicked
  useEffect(() => {
    function handleEdit(event: Event) {
      const customEvent = event as CustomEvent<{ id: string }>;

      if (customEvent.detail.id === test.id) {
        const editor = document.querySelector(
          `[data-test-editor="${test.id}"]`
        ) as HTMLDetailsElement | null;

        if (editor) {
          editor.open = true;
          editor.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }
      }
    }

    window.addEventListener("cci-edit-test", handleEdit);

    return () => {
      window.removeEventListener("cci-edit-test", handleEdit);
    };
  }, [test.id]);

  const updateQuestion = (
    index: number,
    change: Partial<Question>
  ) => {
    setQuestions((current) =>
      current.map((question, i) =>
        i === index ? { ...question, ...change } : question
      )
    );
  };

  function addQuestion() {
    setQuestions((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        prompt: "",
        options:
          test.test_type === "objective"
            ? ["", "", "", ""]
            : undefined,
        correctOptionIndex: 0,
        marks: 1,
      },
    ]);
  }

  function deleteQuestion(index: number) {
    const question = questions[index];

    if (question.image_path) {
      setRemovedPaths((current) => [
        ...current,
        question.image_path!,
      ]);
    }

    setQuestions((current) =>
      current.filter((_, i) => i !== index)
    );
  }

  async function upload(index: number, file?: File) {
    if (!file) return;

    setError("");

    const form = new FormData();
    form.set("file", file);

    try {
      const response = await fetch("/api/admin/test-images", {
        method: "POST",
        body: form,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Upload failed.");
      }

      const oldPath = questions[index].image_path;

      if (oldPath) {
        setRemovedPaths((current) => [...current, oldPath]);
      }

      updateQuestion(index, { image_path: data.path });

      if (data.url) {
        setPreviews((current) => ({
          ...current,
          [data.path]: data.url,
        }));
      } else {
        const previewResponse = await fetch(
          `/api/admin/test-images?path=${encodeURIComponent(data.path)}`
        );
        const previewData = await previewResponse.json();

        if (previewData.url) {
          setPreviews((current) => ({
            ...current,
            [data.path]: previewData.url,
          }));
        }
      }
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Upload failed."
      );
    }
  }

  function removeImage(index: number) {
    const path = questions[index].image_path;

    if (!path) return;

    setRemovedPaths((current) => [...current, path]);
    updateQuestion(index, { image_path: undefined });
  }

  async function save() {
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const changedQuestions =
        JSON.stringify(questions) !==
        JSON.stringify(initial.questions ?? []);

      const response = await fetch("/api/admin/records", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          table: "tests",
          id: test.id,
          data: {
            title: test.title,
            description: test.description || "",
            duration_minutes: Number(test.duration_minutes),
            starts_at: test.starts_at
              ? new Date(test.starts_at).toISOString()
              : null,
            ends_at: test.ends_at
              ? new Date(test.ends_at).toISOString()
              : null,
            published: test.published,
            ...(changedQuestions ? { questions } : {}),
          },
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not update test.");
      }

      // Delete replaced/removed images only after successful save
      const cleanupResults = await Promise.all(
        removedPaths.map(async (path) => {
          try {
            const response = await fetch("/api/admin/test-images", {
              method: "DELETE",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ path }),
            });

            return response.ok;
          } catch {
            return false;
          }
        })
      );

      const failedCleanupPaths = removedPaths.filter(
        (_, index) => !cleanupResults[index]
      );

      setRemovedPaths(failedCleanupPaths);

      setMessage(
        failedCleanupPaths.length
          ? "Test saved, but some unused images could not be deleted."
          : "Test saved successfully."
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not update test."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <details
      data-test-editor={test.id}
      className="admin-create"
    >
      <summary>Edit test: {initial.title}</summary>

      <div className="admin-create-form">
        <div className="form-grid">
          <label>
            Title
            <input
              className="w-full rounded-lg border border-slate-200 px-3 py-3"
              value={test.title}
              onChange={(e) =>
                setTest({ ...test, title: e.target.value })
              }
            />
          </label>

          <label>
            Duration (minutes)
            <input
              type="number"
              min="1"
              className="w-full rounded-lg border border-slate-200 px-3 py-3"
              value={test.duration_minutes}
              onChange={(e) =>
                setTest({
                  ...test,
                  duration_minutes: Number(e.target.value),
                })
              }
            />
          </label>

          <label>
            Start time
            <input
              type="datetime-local"
              className="w-full rounded-lg border border-slate-200 px-3 py-3"
              value={local(test.starts_at)}
              onChange={(e) =>
                setTest({
                  ...test,
                  starts_at: e.target.value || null,
                })
              }
            />
          </label>

          <label>
            End time
            <input
              type="datetime-local"
              className="w-full rounded-lg border border-slate-200 px-3 py-3"
              value={local(test.ends_at)}
              onChange={(e) =>
                setTest({
                  ...test,
                  ends_at: e.target.value || null,
                })
              }
            />
          </label>

          <label className="form-full">
            Instructions
            <textarea
              className="w-full rounded-lg border border-slate-200 px-3 py-3"
              value={test.description || ""}
              onChange={(e) =>
                setTest({
                  ...test,
                  description: e.target.value,
                })
              }
            />
          </label>
        </div>

        {/* Questions */}
        <div className="space-y-4 mt-5">
          <div className="flex justify-between items-center flex-wrap gap-3">
            <h3 className="font-semibold">
              Questions ({questions.length})
            </h3>

            <button
              type="button"
              className="button button-secondary"
              onClick={addQuestion}
            >
              <Plus size={16} />
              Add Question
            </button>
          </div>

          {questions.map((question, index) => (
            <div
              key={question.id}
              className="rounded-xl border border-slate-200 p-4"
            >
              <div className="flex justify-between items-center">
                <strong>Question {index + 1}</strong>

                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => deleteQuestion(index)}
                  aria-label={`Delete question ${index + 1}`}
                >
                  <X size={15} />
                  Remove
                </button>
              </div>

              <label className="block mt-3">
                Question
                <textarea
                  className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-3"
                  value={question.prompt}
                  onChange={(e) =>
                    updateQuestion(index, {
                      prompt: e.target.value,
                    })
                  }
                />
              </label>

              {test.test_type === "objective" && (
                <div className="mt-3 space-y-2">
                  <strong>Options</strong>

                  {(question.options ?? []).map(
                    (option, optionIndex) => (
                      <div
                        key={optionIndex}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="radio"
                          name={`correct-${test.id}-${question.id}`}
                          checked={
                            question.correctOptionIndex === optionIndex
                          }
                          onChange={() =>
                            updateQuestion(index, {
                              correctOptionIndex: optionIndex,
                            })
                          }
                          aria-label={`Mark option ${optionIndex + 1} as correct`}
                        />

                        <input
                          className="w-full rounded-lg border border-slate-200 px-3 py-3"
                          value={option}
                          placeholder={`Option ${optionIndex + 1}`}
                          onChange={(e) => {
                            const options = [
                              ...(question.options ?? []),
                            ];

                            options[optionIndex] = e.target.value;

                            updateQuestion(index, { options });
                          }}
                        />
                      </div>
                    )
                  )}

                  <button
                    type="button"
                    className="button button-secondary"
                    onClick={() =>
                      updateQuestion(index, {
                        options: [
                          ...(question.options ?? []),
                          "",
                        ],
                      })
                    }
                  >
                    <Plus size={14} />
                    Add option
                  </button>
                </div>
              )}

              <label className="block mt-3">
                Marks
                <input
                  type="number"
                  min="0"
                  className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-3"
                  value={question.marks ?? 1}
                  onChange={(e) =>
                    updateQuestion(index, {
                      marks: Number(e.target.value),
                    })
                  }
                />
              </label>

              {question.image_path && previews[question.image_path] && (
                <img
                  src={previews[question.image_path]}
                  alt={`Question ${index + 1}`}
                  className="mt-3 max-h-48 rounded border"
                />
              )}

              <div className="mt-3 flex flex-wrap gap-3 items-center">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) =>
                    void upload(index, e.target.files?.[0])
                  }
                />

                {question.image_path && (
                  <button
                    type="button"
                    className="button button-secondary"
                    onClick={() => removeImage(index)}
                  >
                    <Trash2 size={14} />
                    Remove image
                  </button>
                )}
              </div>
            </div>
          ))}

          {questions.length === 0 && (
            <p className="text-sm text-slate-500">
              No questions added yet. Click Add Question to begin.
            </p>
          )}
        </div>

        {error && <p className="form-error">{error}</p>}
        {message && <p className="form-notice">{message}</p>}

        <button
          type="button"
          className="button button-primary mt-4"
          disabled={busy}
          onClick={() => void save()}
        >
          {busy ? (
            <LoaderCircle className="spin" size={16} />
          ) : (
            <Save size={16} />
          )}
          {busy ? "Saving…" : "Save changes"}
        </button>
      </div>
    </details>
  );
}
