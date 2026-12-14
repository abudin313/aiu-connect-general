import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_courses",
  title: "List courses",
  description: "List student-published courses on AIU Connect, newest first. Optional text search and category filter.",
  inputSchema: {
    search: z.string().trim().min(1).optional().describe("Match against course title."),
    category: z.string().trim().min(1).optional().describe("Filter by course category."),
    limit: z.number().int().min(1).max(50).default(20).describe("Maximum number of courses to return."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ search, category, limit }, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    let query = supabaseForUser(ctx)
      .from("courses")
      .select("id,title,description,category,level,format,language,duration,price,price_type,instructor,contact,created_at")
      .order("created_at", { ascending: false })
      .limit(limit ?? 20);
    if (search) query = query.ilike("title", `%${search}%`);
    if (category) query = query.eq("category", category);
    const { data, error } = await query;
    return error
      ? { content: [{ type: "text", text: error.message }], isError: true }
      : { content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: { courses: data ?? [] } };
  },
});
