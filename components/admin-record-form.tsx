
"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, LoaderCircle, Plus, Trash2 } from "lucide-react";

type Field = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "number" | "url" | "datetime-local" | "checkbox";
  placeholder?: string;
  wide?: boolean;
};

type Question = {
  id: string;
  prompt: string;
  options: string[];
  correctOptionIndex: number;
  marks: number;
  image_path?: string;
};

const configs: Record<string, { title: string; fields: Field[] }> = {
  enrollments: {
    title: "Enrol a student",
    fields: [
      { key: "student_id", label: "Student profile ID (UUID)" },
      { key: "course_id", label: "Course ID (UUID)" },
      { key: "status", label: "Status", placeholder: "active" },
      { key: "progress", label: "Progress (0–100)", type: "number" },
    ],
  },
  courses: {
    title: "Add a course",
    fields: [
      { key: "title", label: "Course title" },
      { key: "slug", label: "URL slug", placeholder: "class-11-science" },
      { key: "category", label: "Category", placeholder: "Foundation / Entrance preparation" },
      { key: "level", label: "Class / level" },
      { key: "subjects", label: "Subjects (comma separated)", wide: true },
      { key: "mode", label: "Learning modes (comma separated)", placeholder: "online,offline", wide: true },
      { key: "description", label: "Description", type: "textarea", wide: true },
      { key: "published", label: "Publish immediately", type: "checkbox" },
    ],
  },
  faculty: {
    title: "Add a faculty profile",
    fields: [
      { key: "full_name", label: "Faculty name" },
      { key: "subject", label: "Subject" },
      { key: "qualification", label: "Qualification" },
      { key: "experience_years", label: "Experience (years)", type: "number" },
      { key: "photo_url", label: "Photo URL", type: "url", wide: true },
      { key: "bio", label: "Introduction", type: "textarea", wide: true },
      { key: "published", label: "Publish profile", type: "checkbox" },
    ],
  },
  announcements: {
    title: "Create an announcement",
    fields: [
      { key: "title", label: "Announcement title", wide: true },
      { key: "body", label: "Announcement message", type: "textarea", wide: true },
      { key: "published", label: "Publish immediately", type: "checkbox" },
    ],
  },
  lectures: {
    title: "Add a lecture",
    fields: [
      { key: "title", label: "Lecture title" },
      { key: "course_id", label: "Course ID (optional)" },
      { key: "description", label: "Description", type: "textarea", wide: true },
      { key: "video_url", label: "Recorded video URL", type: "url" },
      { key: "live_url", label: "Live class URL", type: "url" },
      { key: "starts_at", label: "Start time", type: "datetime-local" },
      { key: "duration_minutes", label: "Duration (minutes)", type: "number" },
      { key: "published", label: "Publish lecture", type: "checkbox" },
    ],
  },
  materials: {
    title: "Add study material",
    fields: [
      { key: "title", label: "Material title" },
      { key: "course_id", label: "Course ID (optional)" },
      { key: "description", label: "Description", type: "textarea", wide: true },
      { key: "file_url", label: "File URL", type: "url", wide: true },
      { key: "file_type", label: "File type", placeholder: "PDF / Worksheet / Image" },
      { key: "published", label: "Publish material", type: "checkbox" },
    ],
  },
};

const inputClass = "w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

export function AdminRecordForm({ section }: { section: string }) {
  const config = configs[section];
  const router = useRouter();

  const [values, setValues] = useState<Record<string, string | boolean>>({
    published: false,
    duration_minutes: "60",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [testType, setTestType] = useState("objective");
  const [examType, setExamType] = useState("jee_main");
  const [subject, setSubject] = useState("Physics");
  const [answerFormat, setAnswerFormat] = useState("both");
  const [positiveMarks, setPositiveMarks] = useState("4");
  const [negativeMarks, setNegativeMarks] = useState("1");
  const [endTime, setEndTime] = useState("");
  const [attemptLimit, setAttemptLimit] = useState("1");
  const [settings, setSettings] = useState({ randomize_questions: false, randomize_options: false, require_fullscreen: false, warning_threshold: "3", violation_action: "record" });
  const [questions, setQuestions] = useState<Question[]>([
    {
      id: "q1",
      prompt: "",
      options: ["", "", "", ""],
      correctOptionIndex: 0,
      marks: 4,
    },
  ]);

  if (!config && section !== "tests") return null;

  function update(key: string, value: string | boolean) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function updateQuestion(index: number, changes: Partial<Question>) {
    setQuestions((current) =>
      current.map((question, i) =>
        i === index ? { ...question, ...changes } : question
      )
    );
  }

  function addQuestion() {
    setQuestions((current) => [
      ...current,
      {
        id: `q${Date.now()}`,
        prompt: "",
        options: ["", "", "", ""],
        correctOptionIndex: 0,
        marks: 4,
      },
    ]);
  }

  function removeQuestion(index: number) {
    setQuestions((current) => current.filter((_, i) => i !== index));
  }

  async function uploadQuestionImage(index: number, file: File | undefined) {
    if (!file) return;
    setError("");
    const form = new FormData(); form.set("file", file);
    const response = await fetch("/api/admin/test-images", { method: "POST", body: form });
    const data = await response.json();
    if (!response.ok) { setError(data.error || "Image upload failed."); return; }
    updateQuestion(index, { image_path: data.path });
  }

  const maxScore =
    testType === "objective"
      ? questions.reduce((sum, q) => sum + Number(q.marks || 0), 0)
      : questions.reduce((sum, q) => sum + Number(q.marks || 0), 0);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const payload: Record<string, unknown> = {};

      if (section === "tests") {
        if (!String(values.title || "").trim()) {
          throw new Error("Please enter a test title.");
        }

        if (!questions.length || questions.some((q) => !q.prompt.trim())) {
          throw new Error("Please enter every question.");
        }

        if (
          testType === "objective" &&
          questions.some((q) => q.options.some((option) => !option.trim()))
        ) {
          throw new Error("Please fill all four options for every MCQ.");
        }

        if (
          testType === "objective" &&
          questions.some((q) => q.marks <= 0)
        ) {
          throw new Error("Question marks must be greater than zero.");
        }

        Object.assign(payload, {
          title: values.title,
          description: values.description || "",
          duration_minutes: Number(values.duration_minutes || 60),
          max_score: maxScore,
          test_type: testType,
          exam_type: examType,
          subject: examType === "subject_wise" ? subject : null,
          marking_scheme: {
            positive_marks: Number(positiveMarks),
            negative_marks: Number(negativeMarks),
            answer_format: answerFormat,
          },
          attempt_limit: Number(attemptLimit || 1),
          exam_settings: { ...settings, warning_threshold: Number(settings.warning_threshold), auto_submit: true, allow_resume: true },
          questions: questions.map((q) =>
            testType === "objective"
              ? q
              : {
                  id: q.id,
                  prompt: q.prompt,
                  marks: Number(q.marks),
                }
          ),
          published: Boolean(values.published),
        });

        if (values.starts_at) {
          payload.starts_at = new Date(String(values.starts_at)).toISOString();
        }
        if (endTime) {
          const end = new Date(endTime);
          if (Number.isNaN(end.getTime()) || (values.starts_at && end <= new Date(String(values.starts_at)))) throw new Error("End time must be later than the start time.");
          payload.ends_at = end.toISOString();
        }

        if (values.course_id) {
          payload.course_id = values.course_id;
        }
      } else {
        for (const field of config!.fields) {
          const raw = values[field.key];
          if (raw === undefined || raw === "") continue;

          if (field.type === "checkbox") {
            payload[field.key] = Boolean(raw);
          } else if (
            ["duration_minutes", "experience_years", "progress"].includes(field.key)
          ) {
            payload[field.key] = Number(raw);
          } else if (field.key === "subjects" || field.key === "mode") {
            payload[field.key] = String(raw)
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean);
          } else if (field.key === "starts_at") {
            payload[field.key] = new Date(String(raw)).toISOString();
          } else {
            payload[field.key] = raw;
          }
        }
      }

      const response = await fetch("/api/admin/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table: section === "materials" ? "study_materials" : section,
          data: payload,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not create record.");
      }

      setMessage("Record created successfully.");
      setValues({ published: false, duration_minutes: "60" });
      if (section === "tests") {
        setQuestions([
          {
            id: "q1",
            prompt: "",
            options: ["", "", "", ""],
            correctOptionIndex: 0,
            marks: 4,
          },
        ]);
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Check the form and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <details className="admin-create">
      <summary>
        <Plus size={16} />
        {section === "tests" ? "Create a test" : config!.title}
        <ArrowUpRight size={14} />
      </summary>

      <form onSubmit={submit} className="admin-create-form">
        {section !== "tests" ? (
          <div className="form-grid">
            {config!.fields.map((field) => (
              <label key={field.key} className={field.wide ? "form-full" : ""}>
                {field.type === "checkbox" ? (
                  <span className="admin-checkbox">
                    <input
                      type="checkbox"
                      checked={Boolean(values[field.key])}
                      onChange={(e) => update(field.key, e.target.checked)}
                    />
                    {field.label}
                  </span>
                ) : (
                  <>
                    {field.label}
                    {field.type === "textarea" ? (
                      <textarea
                        className={inputClass}
                        rows={3}
                        value={String(values[field.key] ?? "")}
                        onChange={(e) => update(field.key, e.target.value)}
                      />
                    ) : (
                      <input
                        className={inputClass}
                        type={field.type || "text"}
                        value={String(values[field.key] ?? "")}
                        placeholder={field.placeholder || ""}
                        onChange={(e) => update(field.key, e.target.value)}
                      />
                    )}
                  </>
                )}
              </label>
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="block text-sm font-bold text-slate-700">
                Test title
                <input
                  required
                  className={inputClass}
                  value={String(values.title || "")}
                  onChange={(e) => update("title", e.target.value)}
                  placeholder="e.g. Physics Mock Test 01"
                />
              </label>

              <label className="block text-sm font-bold text-slate-700">
                Duration (minutes)
                <input
                  required
                  min="1"
                  type="number"
                  className={inputClass}
                  value={String(values.duration_minutes || "60")}
                  onChange={(e) => update("duration_minutes", e.target.value)}
                />
              </label>

              <label className="block text-sm font-bold text-slate-700 md:col-span-2">
                Instructions
                <textarea
                  rows={3}
                  className={inputClass}
                  value={String(values.description || "")}
                  onChange={(e) => update("description", e.target.value)}
                  placeholder="Instructions visible to students..."
                />
              </label>

              <label className="block text-sm font-bold text-slate-700">
                Start time
                <input
                  type="datetime-local"
                  className={inputClass}
                  value={String(values.starts_at || "")}
                  onChange={(e) => update("starts_at", e.target.value)}
                />
              </label>

              <label className="block text-sm font-bold text-slate-700">
                End time (optional)
                <input type="datetime-local" className={inputClass} value={endTime} onChange={(e) => setEndTime(e.target.value)} />
              </label>

              <label className="block text-sm font-bold text-slate-700">
                Maximum attempts
                <input min="1" type="number" className={inputClass} value={attemptLimit} onChange={(e) => setAttemptLimit(e.target.value)} />
              </label>

              <label className="flex items-center gap-3 pt-6 text-sm font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={Boolean(values.published)}
                  onChange={(e) => update("published", e.target.checked)}
                />
                Publish test immediately
              </label>
            </div>

            <div className="rounded-xl border border-slate-200 p-5">
              <h3 className="mb-4 text-base font-extrabold text-slate-900">
                01. Test configuration
              </h3>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <label className="text-sm font-bold text-slate-700">
                  Test type
                  <select
                    className={inputClass}
                    value={testType}
                    onChange={(e) => setTestType(e.target.value)}
                  >
                    <option value="objective">Objective Test</option>
                    <option value="subjective">Subjective Test</option>
                  </select>
                </label>

                <label className="text-sm font-bold text-slate-700">
                  Exam category
                  <select
                    className={inputClass}
                    value={examType}
                    onChange={(e) => setExamType(e.target.value)}
                  >
                    <option value="jee_main">JEE Main</option>
                    <option value="jee_advanced">JEE Advanced</option>
                    <option value="subject_wise">Subject-wise</option>
                  </select>
                </label>

                {examType === "subject_wise" && (
                  <label className="text-sm font-bold text-slate-700">
                    Subject
                    <select
                      className={inputClass}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                    >
                      <option>Physics</option>
                      <option>Chemistry</option>
                      <option>Mathematics</option>
                    </select>
                  </label>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-5">
              <h3 className="mb-4 text-base font-extrabold text-slate-900">03. Security and attempt policy</h3>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {([['randomize_questions', 'Randomize questions per student'], ['randomize_options', 'Randomize MCQ options'], ['require_fullscreen', 'Require fullscreen before test']] as const).map(([key, label]) => <label key={key} className="flex items-center gap-2 text-sm font-bold text-slate-700"><input type="checkbox" checked={settings[key]} onChange={(e) => setSettings((current) => ({ ...current, [key]: e.target.checked }))} />{label}</label>)}
                <label className="text-sm font-bold text-slate-700">Warning threshold<input min="1" type="number" className={inputClass} value={settings.warning_threshold} onChange={(e) => setSettings((current) => ({ ...current, warning_threshold: e.target.value }))} /></label>
                <label className="text-sm font-bold text-slate-700">At threshold<select className={inputClass} value={settings.violation_action} onChange={(e) => setSettings((current) => ({ ...current, violation_action: e.target.value }))}><option value="record">Record only</option><option value="warn">Warn student</option><option value="submit">Automatically submit</option></select></label>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-5">
              <h3 className="mb-4 text-base font-extrabold text-slate-900">
                02. Marking scheme
              </h3>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <label className="text-sm font-bold text-slate-700">
                  Correct answer marks
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    className={inputClass}
                    value={positiveMarks}
                    onChange={(e) => setPositiveMarks(e.target.value)}
                  />
                </label>

                <label className="text-sm font-bold text-slate-700">
                  Incorrect answer penalty
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    className={inputClass}
                    value={negativeMarks}
                    onChange={(e) => setNegativeMarks(e.target.value)}
                  />
                </label>

                {testType === "subjective" && (
                  <label className="text-sm font-bold text-slate-700 md:col-span-2">
                    Student answer format
                    <select
                      className={inputClass}
                      value={answerFormat}
                      onChange={(e) => setAnswerFormat(e.target.value)}
                    >
                      <option value="text">Text answer</option>
                      <option value="upload">Upload handwritten answer</option>
                      <option value="both">Text or handwritten upload</option>
                    </select>
                  </label>
                )}
              </div>

              <p className="mt-3 text-xs text-slate-500">
                These are stored as test settings. Advanced question-specific
                marking rules will be added separately.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-5">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    03. Questions
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Add questions and set marks for each question.
                  </p>
                </div>

                <div className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-extrabold text-blue-700">
                  Total: {maxScore} marks
                </div>
              </div>

              <div className="space-y-5">
                {questions.map((question, index) => (
                  <div
                    key={question.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <h4 className="text-sm font-extrabold text-slate-800">
                        Question {index + 1}
                      </h4>

                      <button
                        type="button"
                        onClick={() => removeQuestion(index)}
                        disabled={questions.length === 1}
                        className="flex items-center gap-1 text-xs font-bold text-red-600 disabled:opacity-30"
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </div>

                    <label className="block text-sm font-bold text-slate-700">
                      Question
                      <textarea
                        required
                        rows={3}
                        className={inputClass}
                        value={question.prompt}
                        onChange={(e) =>
                          updateQuestion(index, { prompt: e.target.value })
                        }
                        placeholder="Enter your question..."
                      />
                    </label>

                    <label className="mt-4 block text-sm font-bold text-slate-700">Question image (JPEG, PNG or WebP; max 5 MB)<input type="file" accept="image/jpeg,image/png,image/webp" className="mt-2 block text-sm" onChange={(e) => void uploadQuestionImage(index, e.target.files?.[0])} />{question.image_path && <small className="mt-1 block text-emerald-700">Image uploaded. Choose a new file to replace it.</small>}</label>

                    {testType === "objective" && (
                      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                        {question.options.map((option, optionIndex) => (
                          <label
                            key={optionIndex}
                            className="text-xs font-bold text-slate-600"
                          >
                            Option {String.fromCharCode(65 + optionIndex)}
                            <input
                              required
                              className={inputClass}
                              value={option}
                              onChange={(e) => {
                                const options = [...question.options];
                                options[optionIndex] = e.target.value;
                                updateQuestion(index, { options });
                              }}
                              placeholder={`Enter option ${String.fromCharCode(65 + optionIndex)}`}
                            />
                          </label>
                        ))}
                      </div>
                    )}

                    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                      {testType === "objective" && (
                        <label className="text-sm font-bold text-slate-700">
                          Correct answer
                          <select
                            className={inputClass}
                            value={question.correctOptionIndex}
                            onChange={(e) =>
                              updateQuestion(index, {
                                correctOptionIndex: Number(e.target.value),
                              })
                            }
                          >
                            <option value={0}>Option A</option>
                            <option value={1}>Option B</option>
                            <option value={2}>Option C</option>
                            <option value={3}>Option D</option>
                          </select>
                        </label>
                      )}

                      <label className="text-sm font-bold text-slate-700">
                        Marks
                        <input
                          type="number"
                          min="1"
                          step="0.5"
                          required
                          className={inputClass}
                          value={question.marks}
                          onChange={(e) =>
                            updateQuestion(index, {
                              marks: Number(e.target.value),
                            })
                          }
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={addQuestion}
                className="mt-5 flex items-center gap-2 rounded-lg border border-blue-200 px-4 py-3 text-sm font-extrabold text-blue-700 hover:bg-blue-50"
              >
                <Plus size={16} /> Add question
              </button>
            </div>
          </div>
        )}

        {error && <p className="form-error">{error}</p>}
        {message && <p className="form-notice">{message}</p>}

        <button
          className="button button-primary mt-5"
          disabled={loading}
          type="submit"
        >
          {loading ? (
            <LoaderCircle size={16} className="spin" />
          ) : (
            <Plus size={16} />
          )}
          Save record
        </button>
      </form>
    </details>
  );
}
