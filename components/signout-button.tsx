"use client";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
export function SignOutButton() {
  const router = useRouter();
  async function signOut() {
    try { const supabase = createClient(); await supabase.auth.signOut(); } finally { router.replace("/login"); router.refresh(); }
  }
  return <button className="portal-signout" onClick={signOut}>Sign out</button>;
}
