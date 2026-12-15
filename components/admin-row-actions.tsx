
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { X } from "lucide-react";
import { TestEditor } from "@/components/test-editor";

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

export function AdminRowActions({
  table,
  id,
  published,
  status,
  test,
}: {
  table: string;
  id: string;
  published?: boolean;
  status?: string;
  test?: EditableTest;
}) {
  const router = useRouter();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);

  async function patch(data: Record<string, unknown>) {
    setBusy(true);
    setError("");

    try {
      const response = await fetch("/api/admin/records", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ table, id, data }),
      });

      const body = await response.json();

      if (!response.ok) {
        throw new Error(body.error || "Update failed");
      }

      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    } finally {
      setBusy(false);
    }
  }

  if (table === "tests") {
    return (
      <>
        <div className="admin-row-action flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!test}
            onClick={() => setEditing(true)}
          >
            Edit
          </button>

          <button
            type="button"
            disabled={busy || published === undefined}
            onClick={() => void patch({ published: !published })}
          >
            {busy ? "Saving…" : published ? "Unpublish" : "Publish"}
          </button>
        </div>

        {error && <small className="text-red-600">{error}</small>}

        {editing && test && (
          <div className="fixed inset-0 z-[100] flex flex-col bg-slate-100">
            <header className="flex shrink-0 items-center justify-between border-b bg-white px-6 py-4 shadow-sm">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Edit test
                </h2>
                <p className="text-sm text-slate-500">{test.title}</p>
              </div>

              <button
                type="button"
                onClick={() => setEditing(false)}
                className="flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-slate-100"
              >
                <X size={18} />
                Close editor
              </button>
            </header>

            <main className="min-h-0 flex-1 overflow-y-auto">
              <div className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8">
                <TestEditor initial={test} />
              </div>
            </main>
          </div>
        )}
      </>
    );
  }

  if (table === "doubt_tickets") {
    return (
      <div className="admin-row-action">
        <select
          aria-label="Update doubt status"
          disabled={busy}
          value={status || "open"}
          onChange={(e) => void patch({ status: e.target.value })}
        >
          <option value="open">Open</option>
          <option value="in_progress">In progress</option>
          <option value="answered">Answered</option>
          <option value="closed">Closed</option>
        </select>

        {error && <small>{error}</small>}
      </div>
    );
  }

  if (table === "enquiries") {
    return (
      <div className="admin-row-action">
        <select
          aria-label="Update enquiry status"
          disabled={busy}
          value={status || "new"}
          onChange={(e) => void patch({ status: e.target.value })}
        >
          <option value="new">New</option>
          <option value="contacted">Contacted</option>
          <option value="counselling_scheduled">Counselling scheduled</option>
          <option value="admitted">Admitted</option>
          <option value="closed">Closed</option>
        </select>

        {error && <small>{error}</small>}
      </div>
    );
  }

  if (published === undefined) return null;

  return (
    <div className="admin-row-action">
      <button
        type="button"
        disabled={busy}
        onClick={() => void patch({ published: !published })}
      >
        {busy ? "Saving…" : published ? "Unpublish" : "Publish"}
      </button>

      {error && <small>{error}</small>}
    </div>
  );
}
