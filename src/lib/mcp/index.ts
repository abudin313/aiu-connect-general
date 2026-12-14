import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listCourses from "./tools/list-courses";
import listEvents from "./tools/list-events";
import listProducts from "./tools/list-products";
import getMyProfile from "./tools/get-my-profile";
import createEvent from "./tools/create-event";
import listMyNotifications from "./tools/list-my-notifications";

const projectRef = import.meta.env['VITE_SUPABASE_PROJECT_ID'] ?? "project-ref-unset";

export default defineMcp({
  name: "aiu-student-hub",
  title: "AIU Student Hub",
  version: "0.1.0",
  instructions:
    "Tools for AIU Connect, the Albukhary International University student hub. Browse student-published courses, campus events and marketplace listings, read the signed-in student's profile and notifications, and publish new events on their behalf.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [listCourses, listEvents, listProducts, getMyProfile, createEvent, listMyNotifications],
});
