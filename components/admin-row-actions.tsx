"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
export function AdminRowActions({ table, id, published, status }: { table: string; id: string; published?: boolean; status?: string }) {
  const router = useRouter(); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  async function patch(data: Record<string, unknown>) { setBusy(true); setError(""); try { const response = await fetch("/api/admin/records", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ table, id, data }) }); const body = await response.json(); if (!response.ok) throw new Error(body.error || "Update failed"); router.refresh(); } catch (e) { setError(e instanceof Error ? e.message : "Update failed"); } finally { setBusy(false); } }
  if (table === "doubt_tickets") return <div className="admin-row-action"><select aria-label="Update doubt status" disabled={busy} value={status || "open"} onChange={(e) => void patch({ status: e.target.value })}><option value="open">Open</option><option value="in_progress">In progress</option><option value="answered">Answered</option><option value="closed">Closed</option></select>{error && <small>{error}</small>}</div>;
  if (table === "enquiries") return <div className="admin-row-action"><select aria-label="Update enquiry status" disabled={busy} value={status || "new"} onChange={(e) => void patch({ status: e.target.value })}><option value="new">New</option><option value="contacted">Contacted</option><option value="counselling_scheduled">Counselling scheduled</option><option value="admitted">Admitted</option><option value="closed">Closed</option></select>{error && <small>{error}</small>}</div>;
  if (published === undefined) return null;
  return <div className="admin-row-action"><button disabled={busy} onClick={() => void patch({ published: !published })}>{busy ? "Saving…" : published ? "Unpublish" : "Publish"}</button>{error && <small>{error}</small>}</div>;
}
