# AIU Student Hub

Here's an enhanced, professional prompt for Lovable:

Build a professional student community platform called AIU Connect — the official digital hub for Albukhary International University (AIU) students in Malaysia. This should be a full-stack web application built with React, TanStack Router, and Supabase.

Brand Identity:

Name: AIU Connect

Tagline: "Connecting Albukhary Students"

Primary color: Turquoise (#00B4B4)

Background: Warm cream white

Accent: Gold (#D4AF37)

Typography: Fraunces (headings) + Inter (body)

Logo: AIU Connect with university shield icon

Tone: Professional, modern, student-friendly

Pages & Features:

Home Page

Hero section with animated gradient background, main tagline, and two CTA buttons (Explore Courses, Join Community)

Statistics bar showing number of students, courses, events, products

Featured courses section (3 cards)

Upcoming events preview

Marketplace highlights

Testimonials section from students

Newsletter signup section

Professional footer with links and social media icons

Courses Page

Grid layout with search bar and category filters

Categories: All, TOEFL & IELTS, Programming, Trading, Languages, Academic, Design, Business

Each course card shows: cover image OR video preview, title, instructor avatar and name, rating stars, price in RM, duration, format badge, level badge, contact number

Multi-step course posting form (4 steps): Basic Info, Pricing & Format, Curriculum, Review & Publish

Video upload support (MP4/MOV up to 50MB) via Supabase Storage

Image upload for course cover

Certificate of completion option

Syllabus module builder

Only course owner can delete their course

Events Page

Card grid with event image, date, time, location, category

Categories: Academic, Sports, Cultural, Career, Workshop, Social

RSVP button on each event

Multi-step event posting form

Calendar view option

Countdown timer for upcoming events

Marketplace Page

Product grid with image, name, price, condition, category, seller info

Categories: Books, Electronics, Clothing, Food, Services, Other

Search and filter by price range and category

Product detail view with multiple images

Contact seller button

Post product form with image upload

Student Profile Page

Avatar, name, year, course of study

My posted courses, events, products

Edit profile option

Activity history

Contact Us Page

Contact form with name, email, subject, message

University map location

Social media links

FAQ accordion section

Authentication Pages

Beautiful sign in and sign up pages

Email verification

Password reset

Profile setup after registration (name, student ID, course of study, year)

Technical Requirements:

React 19 with TanStack Router

Supabase for authentication, database, and storage

Supabase Storage bucket "uploads" for all images and videos with proper RLS policies

Real-time updates using Supabase subscriptions

Full mobile responsive design (works perfectly on phones and tablets)

PWA (Progressive Web App) support so students can install it on their phone like a mobile app

Push notifications support for new events and courses

Offline support for basic browsing

Fast loading with lazy loading for images and videos

SEO optimized with proper meta tags for each page

Dark mode support with toggle button

Database Tables:

profiles (id, user_id, full_name, student_id, course_of_study, year, avatar_url, bio)

courses (id, user_id, title, category, description, instructor, avatar, price, price_type, duration, format, level, language, max_students, syllabus, prerequisites, certificate, image, video, contact, created_at)

events (id, user_id, title, category, description, date, time, location, image, max_attendees, contact, created_at)

products (id, user_id, title, category, description, price, condition, images, contact, created_at)

rsvps (id, user_id, event_id, created_at)

Mobile App Features (PWA):

Install prompt "Add to Home Screen" for Android and iOS

App icon and splash screen

Bottom navigation bar on mobile

Native-like page transitions

Pull to refresh

Touch-friendly buttons and cards (minimum 44px tap targets)

Swipe gestures on cards

Design Details:

Glassmorphism cards with subtle blur effect

Smooth animations and transitions

Skeleton loading screens

Toast notifications for actions

Empty state illustrations

Professional 404 page

Loading spinner

Sticky header with blur backdrop

Floating action button on mobile for quick post

Bottom sheet modals on mobile instead of dialogs

Paste this into Lovable and it will build a complete, professional platform that also works as a mobile app! 😊

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://aiu-connect-general.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0676ffee-9969-4b71-8f4b-c0de6cfde358).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
