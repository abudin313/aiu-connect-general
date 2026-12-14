## AIU Connect — Phased Build Plan

This is a large platform. To ship a high-quality result rather than a shallow draft of everything, I'll build it in **3 phases**. Phase 1 below is what I'll do now; phases 2–3 follow in later turns.

---

### Phase 1 (this turn) — Foundation + core browsing

**Brand & design system**
- Turquoise `#00B4B4` primary, cream background, gold `#D4AF37` accent — defined as `oklch` tokens in `src/styles.css`
- Fonts: Fraunces (headings), Inter (body) via Google Fonts
- Glassmorphism card variant, gradient hero, button variants (`hero`, `accent`)
- Dark mode tokens + toggle
- Logo mark (shield + "AIU Connect") as inline SVG component

**Backend (Lovable Cloud)**
- Tables: `profiles`, `courses`, `events`, `products`, `rsvps` with RLS (owner-only write, public read)
- `uploads` storage bucket (public) with RLS policies
- Auto-create profile trigger on signup
- Email/password auth + Google sign-in

**Routes shipped**
- `/` — Hero, stats bar, featured courses, upcoming events, marketplace highlights, testimonials, newsletter, footer
- `/courses` — grid + search + category filter (cards w/ video preview support)
- `/events` — card grid + RSVP button
- `/marketplace` — product grid + filters
- `/login`, `/signup`, `/reset-password`
- `/_authenticated/profile` — avatar, info, my posts
- `/contact` — form + FAQ accordion
- Sticky blurred header + mobile bottom nav + floating action button
- 404 page, skeleton loaders, toast notifications

### Phase 2 (next turn)

- Multi-step posting forms (courses 4-step, events, products) with image/video upload to `uploads` bucket
- Course / event / product detail pages
- Edit profile + activity history
- Calendar view + countdown timers for events
- Real-time updates via Supabase subscriptions

### Phase 3 (later)

- PWA (manifest + installable), push notifications
- Pull-to-refresh, swipe gestures, bottom-sheet modals
- SEO polish (sitemap, per-route og:image generation)
- Empty-state illustrations

---

### Technical notes

- TanStack Start file-based routes, server functions for protected DB reads/writes
- `_authenticated` layout for protected routes
- Supabase RLS: anyone can `SELECT` on courses/events/products; only `auth.uid() = user_id` can insert/update/delete
- `rsvps` unique (user_id, event_id)
- Storage: public-read `uploads` bucket, authenticated write, owner delete

After Phase 1 you'll have a fully working, beautiful, browsable platform with auth — you can immediately sign up, log in, and view content. Posting flows + PWA come in phases 2–3.

Approve to start Phase 1, or tell me to reshuffle priorities (e.g. "skip events, focus on courses + posting flow first").