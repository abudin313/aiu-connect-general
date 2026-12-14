import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_events",
  title: "List events",
  description: "List campus events on AIU Connect, soonest first. Optionally include events that already happened.",
  inputSchema: {
    category: z.string().trim().min(1).optional().describe("Filter by event category."),
    includePast: z.boolean().default(false).describe("Include events whose date has already passed."),
    limit: z.number().int().min(1).max(50).default(20).describe("Maximum number of events to return."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ category, includePast, limit }, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    let query = supabaseForUser(ctx)
      .from("events")
      .select("id,title,description,category,date,time,location,max_attendees,contact,created_at")
      .order("date", { ascending: true })
      .limit(limit ?? 20);
    if (category) query = query.eq("category", category);
    if (!includePast) query = query.gte("date", new Date().toISOString().slice(0, 10));
    const { data, error } = await query;
    return error
      ? { content: [{ type: "text", text: error.message }], isError: true }
      : { content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: { events: data ?? [] } };
  },
});
