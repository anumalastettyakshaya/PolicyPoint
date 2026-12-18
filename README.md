# AbhayaBhima (PolicyPoint)

## What It Does & The Problem It Solves
AbhayaBhima helps users evaluate their insurance needs, explore and compare plans, simulate life events, and manage a portable **Protection Passport** containing their personal details—all in one place backed by Supabase. It addresses the fragmentation and lack of transparency users face when comparing policies and keeping personal details consistent across providers.

## How to Run It

### Prerequisites
- Node.js (v18+ recommended)
- npm

### Setup & Start
1. Clone the repository and move into the project folder:
   ```bash
   git clone <your-repo-url>
   cd PolicyPoint

   Install dependencies:

Bash
npm install
Start the development server:

Bash
npm run dev
Open the local URL shown in your terminal (typically http://localhost:5173).

Environment Variables & Data Location
Supabase configuration: Configured in src/lib/supabaseClient.js (reads environment variables if provided by the deployment/host environment).

Remote database: Supabase PostgreSQL public.profiles table with Row Level Security (RLS) policies scoped to auth.uid() = id.

Columns: id (uuid, references auth.users(id)), full_name, email, date_of_birth, gender, phone, city_country, residency, passport_data (jsonb), updated_at.

Client-side cache: Browser sessionStorage (abhaya_user key) stores the active user profile locally for quick access.

How to Run Tests
Automated unit/end-to-end tests are not configured yet. Core functionality is verified manually:

Sign in via /auth using a Supabase Auth account.

Click your name in the navbar to open the Protection Passport modal.

Click Edit Profile, update personal fields, and click Save Changes to confirm Saved to your profile and database. appears and updates public.profiles in Supabase.

Refresh the page and reopen the profile modal to confirm persistence.

Test the JSON, Markdown, and PDF export buttons.

Architecture & Main Components
Frontend: React, Vite, Tailwind CSS, React Router (src/App.jsx).

Backend / Auth / Database: Supabase (src/lib/supabaseClient.js, src/services/authService.js).

Pages (src/pages/):

LandingPage.jsx, AuthPage.jsx, ExploreCataloguePage.jsx, AssessmentPage.jsx, CoverageResultsPage.jsx, RecommendationsPage.jsx, PlanDetailPage.jsx, AdvisorsBookingPage.jsx, LifeEventsSimulatorPage.jsx, ClaimsTrustTestPage.jsx.

Shared Components (src/components/):

layout/Navbar.jsx — navigation bar and profile modal trigger.

profile/ProtectionPassportModal.jsx — edit-only personal details modal with JSON, Markdown, and PDF export.

chatbot/PlanChatbotDrawer.jsx — plan assistant drawer.

AI Usage Declaration
Coding Assistants: Gemini (used for React/Supabase integration guidance, refactoring ProtectionPassportModal, and drafting this README).

Models / APIs / Agents in App: None.

Pre-built Code, Templates, Snippets & Licences
Open-source libraries used in this project:

React & React Router DOM — MIT Licence

Vite — MIT Licence

Tailwind CSS — MIT Licence

Lucide React — ISC Licence

@supabase/supabase-js — MIT Licence

All application code in this repository was written for this hackathon. No application code from past projects, other hackathons, or other teams was copied.

Limitations & Known Issues
The Protection Passport modal currently focuses only on Person Details (health, lifestyle, and insurer grant sections are intentionally excluded).

Syncing to Supabase public.profiles requires an authenticated Supabase user (existingUser.id matching auth.uid()); unauthenticated edits save only locally to sessionStorage.

No automated test suite is currently configured.