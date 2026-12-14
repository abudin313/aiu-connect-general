import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_products",
  title: "List marketplace listings",
  description: "List items for sale in the AIU Connect student marketplace, newest first.",
  inputSchema: {
    search: z.string().trim().min(1).optional().describe("Match against listing title."),
    category: z.string().trim().min(1).optional().describe("Filter by listing category."),
    maxPrice: z.number().min(0).optional().describe("Only return listings at or below this price."),
    limit: z.number().int().min(1).max(50).default(20).describe("Maximum number of listings to return."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ search, category, maxPrice, limit }, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    let query = supabaseForUser(ctx)
      .from("products")
      .select("id,title,description,category,condition,price,contact,created_at")
      .order("created_at", { ascending: false })
      .limit(limit ?? 20);
    if (search) query = query.ilike("title", `%${search}%`);
    if (category) query = query.eq("category", category);
    if (typeof maxPrice === "number") query = query.lte("price", maxPrice);
    const { data, error } = await query;
    return error
      ? { content: [{ type: "text", text: error.message }], isError: true }
      : { content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: { products: data ?? [] } };
  },
});
