import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_my_notifications",
  title: "List my notifications",
  description: "List the signed-in student's AIU Connect notifications (orders, enrollments), newest first.",
  inputSchema: {
    unreadOnly: z.boolean().default(false).describe("Only return unread notifications."),
    limit: z.number().int().min(1).max(50).default(20).describe("Maximum number of notifications to return."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ unreadOnly, limit }, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    let query = supabaseForUser(ctx)
      .from("notifications")
      .select("id,type,message,is_read,order_id,created_at")
      .order("created_at", { ascending: false })
      .limit(limit ?? 20);
    if (unreadOnly) query = query.eq("is_read", false);
    const { data, error } = await query;
    return error
      ? { content: [{ type: "text", text: error.message }], isError: true }
      : { content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: { notifications: data ?? [] } };
  },
});
