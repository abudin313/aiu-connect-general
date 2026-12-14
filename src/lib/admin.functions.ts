import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const ADMIN_EMAIL = "aiu25102048@student.aiu.edu.my";

function assertAdmin(claims: { email?: string } | Record<string, unknown>) {
  const email = (claims as { email?: string }).email;
  if (email !== ADMIN_EMAIL) {
    throw new Error("Forbidden: admin only");
  }
}

export const listStudentsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    assertAdmin(context.claims as { email?: string });
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: profiles, error: pErr } = await supabaseAdmin
      .from("profiles")
      .select("id, user_id, full_name, student_id, course_of_study, year, bio, avatar_url, created_at, updated_at")
      .order("created_at", { ascending: false });
    if (pErr) throw pErr;

    const emailByUserId = new Map<string, { email: string | null; last_sign_in_at: string | null; created_at: string }>();
    let page = 1;
    const perPage = 200;
    for (;;) {
      const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage });
      if (error) throw error;
      for (const u of data.users) {
        emailByUserId.set(u.id, {
          email: u.email ?? null,
          last_sign_in_at: u.last_sign_in_at ?? null,
          created_at: u.created_at,
        });
      }
      if (data.users.length < perPage) break;
      page++;
    }

    return (profiles ?? []).map((p) => ({
      ...p,
      email: emailByUserId.get(p.user_id)?.email ?? null,
      last_sign_in_at: emailByUserId.get(p.user_id)?.last_sign_in_at ?? null,
      auth_created_at: emailByUserId.get(p.user_id)?.created_at ?? null,
    }));
  });

export const deleteStudentAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { userId: string }) => {
    if (!data?.userId || typeof data.userId !== "string") {
      throw new Error("userId is required");
    }
    return data;
  })
  .handler(async ({ data, context }) => {
    assertAdmin(context.claims as { email?: string });
    if (data.userId === context.userId) {
      throw new Error("You cannot delete your own account from here.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Remove dependent rows that don't cascade from auth.users
    await supabaseAdmin.from("profiles").delete().eq("user_id", data.userId);
    await supabaseAdmin.from("rsvps").delete().eq("user_id", data.userId);
    await supabaseAdmin.from("course_likes").delete().eq("user_id", data.userId);
    await supabaseAdmin.from("course_comments").delete().eq("user_id", data.userId);
    await supabaseAdmin.from("courses").delete().eq("user_id", data.userId);
    await supabaseAdmin.from("events").delete().eq("user_id", data.userId);
    await supabaseAdmin.from("products").delete().eq("user_id", data.userId);
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.userId);
    if (error) throw error;
    return { ok: true };
  });
