# 🎓 Quiz Mania (`QuizMania`) — Multi-Role Examination & Learning Platform

> A modern, production-ready **multi-role quiz, assessment, and analytics platform** built for **Students**, **Teachers / Institutes**, and **Platform Administrators**—featuring live timed examinations, Unlisted/Draft publishing workflows, real-time approval notifications, and interactive analytics.

[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?logo=tailwind-css)](https://tailwindcss.com/)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?logo=prisma)](https://www.prisma.io/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%26%20PostgreSQL-3ECF8E?logo=supabase)](https://supabase.com/)

---

## 💡 Idea & Project Objective

**Quiz Mania** bridges the gap between competitive exam practice and institutional assessment management. Instead of fragmented quiz tools, it provides one unified, bilingual (**English & Hindi**), dark/light-themed platform where:

1. **Students (`LEARNER`)** discover scheduled or live quizzes, practice with real-time countdowns and negative marking support, review detailed question-by-question explanations, and track personal performance across 6 KPIs and interactive charts.
2. **Teachers & Institutes (`CREATOR`)** create assessments (up to 30 MCQs), save them as **Unlisted / Draft** or publish them for Admin review, monitor student participation in real time, receive instant **Admin approval/rejection notifications**, and export reports in **CSV, JSON, or Print/PDF**.
3. **Platform Admins (`SUPER_ADMIN`)** govern platform quality with quiz & institute moderation, student/teacher management, feedback review, and **10 live platform-wide analytics charts**—with instant cross-tab recalculation upon approval or rejection.

---

## 👥 Role-Based Architecture (3 Consolidated Roles)

| Role | DB Enum | Access & Capabilities |
|---|---|---|
| **Student** | `LEARNER` | Default public signup (Email/Password & Google SSO). Attempts quizzes, views results & explanations, tracks personal dashboard (`/dashboard`). |
| **Teacher / Institute** | `CREATOR` | Selected via *"Register as an Organization / Institute"* on `/signup`. Creates/edits quizzes (`/create-quiz`), manages Unlisted/Draft vs Published status, views student attempt & quiz-wise summary reports, receives Admin review notifications, and exports CSV/JSON/PDF. |
| **Admin** | `SUPER_ADMIN` | Assigned only via trusted DB/allowlist process (never public signup). Approves/rejects quizzes (with reason) and institutes, suspends/activates users, deletes/unlists quizzes, reviews feedbacks, and monitors platform-wide charts (`/admin`). |

---

## 🌟 Core Features

- **🏠 Interactive Landing Page (`/`) & Marketplace (`/marketplace`)**:
  - Compact 3D **Live Assessment Simulation** card with multi-question practice, streak counter, XP, and instant feedback.
  - Subject discovery (Politics, Chemistry, Astronomy, Computer Science, Solar System, Biology, GK, Current Affairs, Geography, History, World Map).
  - Search, language filter (`EN` / `HI` / `BOTH`), sorting, and **live ticking countdown timers** (`Starts in DDd HHh MMm SSs`) on upcoming quiz cards.

- **⏱️ Timed Examination Engine (`/quiz/[id]`)**:
  - Live `MM:SS` countdown timer with critical `<2 min` warning, auto-submit on expiry, and LocalStorage recovery.
  - Color-coded Question Palette (Answered, Not Answered, Marked for Review, Not Visited) + anti-cheat copy/context-menu protection.
  - Backend-enforced scoring with optional negative marking and duplicate-submission protection.

- **📊 Role-Aware Dashboards (`/dashboard` & `/admin`)**:
  - **Student Dashboard**: 6 stat cards (Attempted, Passed, Failed, Avg Score, Highest Score, Available Quizzes) + 3 interactive charts + attempt history.
  - **Teacher / Institute Dashboard**: 8 stat cards, **Unlisted / Drafts** & **Publish Now / Move to Unlisted** 1-click toggles, **Admin Review Notifications** banner, **Student Attempt Reports** & **Quiz-Wise Summary Reports** (CSV, JSON, Print/PDF), and **8 interactive charts** (including Pie, Bar, Line, and Doughnut).
  - **Admin Console (`/admin`)**: 8 platform KPIs, Quizzes & Approvals (with Unlisted/Draft filter, Publish/Unlist, Approve/Reject with reason, Delete), Students & Teachers tabs with embedded Bar & Pie charts, Institutes management, Feedbacks tab, CSV/JSON/Print export, and **10 platform-wide charts**.
  - **Live Cross-Tab Sync**: Approving/rejecting a quiz immediately invalidates caches (`revalidatePath` + `no-store`) and broadcasts updates via `BroadcastChannel` so Admin, Teacher, and Student views stay in sync.

- **🔐 Authentication & Security**:
  - **Supabase Auth** (Email/Password with email verification, **Google OAuth SSO**, and **Forgot/Reset Password** at `/reset-password`) + signed HMAC-SHA256 `qm-session` cookies + Edge middleware protection.
  - **PostgreSQL Row-Level Security (RLS)** policies enforced across all tables (`users`, `organizations`, `quizzes`, `questions`, `attempts`, `certificates`, `feedbacks`).

---

## 🛠️ Tech Stack

- **Framework**: [Next.js 14](https://nextjs.org/) (App Router, Server & Client Components)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) + [Lucide Icons](https://lucide.dev/)
- **Charts**: [Recharts](https://recharts.org/)
- **Database & ORM**: [Prisma ORM](https://www.prisma.io/) + [PostgreSQL (Supabase)](https://supabase.com/)
- **Authentication**: [Supabase Auth](https://supabase.com/auth) (`@supabase/ssr`) + Role-Based Access Control

---

## 🚀 Local Development Setup

### 1. Prerequisites
- Node.js 18.17+ or 20.x
- npm

### 2. Clone and Install Dependencies
```bash
git clone https://github.com/vijayypandit/quizzy-learn.git
cd quizzy-learn
npm install
```

### 3. Setup Environment Variables
Copy `.env.example` to `.env` and fill in your Supabase & PostgreSQL credentials:
```env
NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"

DATABASE_URL="postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres?pgbouncer=true&connection_limit=1"
DIRECT_URL="postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres"

NEXTAUTH_SECRET="replace-with-a-random-secret-at-least-32-characters-long"
NEXTAUTH_URL="http://localhost:3000"
```
The application requires a random `NEXTAUTH_SECRET` of at least 32 characters.
Do not use a placeholder value. Local demo accounts and local authentication are
development-only and are disabled in production.

### 4. Database Migrations & Seeding
```bash
npx prisma generate
npx prisma db push
node scripts/apply-migration-and-seed.js
```
The migration script applies the RLS and role-consolidation migrations, then the
profile-update hardening and idempotent quiz-attempt submission migrations. Run it
with the production database credentials before deploying the application.

### 5. Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🧪 Running Tests & Verification

```bash
# TypeScript check
npx tsc --noEmit

# Multi-role RBAC, approval & analytics suite (17 assertions)
node scripts/test-multi-role.mjs

# End-to-end regression suite (30 assertions)
node scripts/test-phase5.mjs

# Production build check
npm run build
```

---

## 📄 License
This project is licensed under the MIT License.
