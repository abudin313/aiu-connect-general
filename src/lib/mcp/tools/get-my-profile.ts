import { defineTool } from "@lovable.dev/mcp-js";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "get_my_profile",
  title: "Get my profile",
  description: "Get the signed-in student's own AIU Connect profile, plus counts of their courses, events and listings.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_input, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const supabase = supabaseForUser(ctx);
    const userId = ctx.getUserId();
    const { data, error } = await supabase.rpc("get_my_profile");
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    const profile = (Array.isArray(data) ? data[0] : data) ?? null;
    const [courses, events, products] = await Promise.all([
      supabase.from("courses").select("id", { count: "exact", head: true }).eq("user_id", userId!),
      supabase.from("events").select("id", { count: "exact", head: true }).eq("user_id", userId!),
      supabase.from("products").select("id", { count: "exact", head: true }).eq("user_id", userId!),
    ]);
    const result = {
      profile,
      email: ctx.getUserEmail() ?? null,
      counts: { courses: courses.count ?? 0, events: events.count ?? 0, products: products.count ?? 0 },
    };
    return { content: [{ type: "text", text: JSON.stringify(result) }], structuredContent: result };
  },
});
