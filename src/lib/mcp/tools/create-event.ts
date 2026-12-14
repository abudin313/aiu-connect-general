import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "create_event",
  title: "Create an event",
  description: "Publish a new campus event on AIU Connect owned by the signed-in student.",
  inputSchema: {
    title: z.string().trim().min(1).describe("Event title."),
    category: z.string().trim().min(1).describe("Event category, e.g. Workshop, Sports, Cultural."),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("Event date as YYYY-MM-DD."),
    time: z.string().trim().min(1).optional().describe("Start time, e.g. 18:00."),
    location: z.string().trim().min(1).optional().describe("Where the event takes place."),
    description: z.string().trim().min(1).optional().describe("Details about the event."),
    contact: z.string().trim().min(1).optional().describe("WhatsApp number or contact detail for the organiser."),
    maxAttendees: z.number().int().min(1).optional().describe("Attendance cap."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated()) return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    const { data, error } = await supabaseForUser(ctx)
      .from("events")
      .insert({
        user_id: ctx.getUserId()!,
        title: input.title,
        category: input.category,
        date: input.date,
        time: input.time ?? null,
        location: input.location ?? null,
        description: input.description ?? null,
        contact: input.contact ?? null,
        max_attendees: input.maxAttendees ?? null,
      })
      .select()
      .single();
    return error
      ? { content: [{ type: "text", text: error.message }], isError: true }
      : { content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: { event: data } };
  },
});
