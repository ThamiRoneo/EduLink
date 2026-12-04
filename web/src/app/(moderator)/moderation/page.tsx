import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { ModerationQueue } from "@/components/moderation/moderation-queue"

/**
 * Server-side gate: proxy enforces authentication for /moderation; this page
 * re-checks the session and then verifies the private role through RPC.
 * DB/RLS verification needed (not verified here):
 * - profiles.role readable by the user; role values constrained (moderator/admin).
 * - notes SELECT/UPDATE for moderation limited to moderator/admin roles in RLS.
 * - notes.approved_by/approved_at/status/rejection_reason updates allowed only via trusted path or RLS.
 */
export default async function ModerationPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login?next=/moderation")
  }

  // Role is private; read it through the owner-scoped RPC, never via a
  // public profile SELECT.
  const { data: profileRows } = await supabase.rpc("get_my_profile")
  const role = (profileRows as Array<{ role?: string }> | null)?.[0]?.role

  if (role !== "moderator" && role !== "admin") {
    redirect("/browse")
  }

  return (
    <div className="min-h-screen bg-background">
      <main className="max-w-6xl mx-auto px-4 py-6">
        <ModerationQueue />
      </main>
    </div>
  )
}
