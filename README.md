# 🎓 Quizzy Learning Platform (`QuizzyLearn.com`)

> A modern, full-stack learning, competitive examination, and credential verification platform combining the best of **Udemy**, **Quizizz**, and **Unstop**.

[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?logo=tailwind-css)](https://tailwindcss.com/)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?logo=prisma)](https://www.prisma.io/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase)](https://supabase.com/)

---

## 🌟 Core Features

- **🏛️ Homepage & Marketplace**:
  - Live partner offers with **Vijay Classes** test series showcase.
  - Subject grouping (13 standard quizzes: Biology, Chemistry, GK, Current Affairs, Geography, History, Polity, World Map).
  - Search, language filter (English / Hindi / Both), Oldest/Newest sorting, and partner-only filter.
  - Testimonial carousel and floating interactive feedback modal with verbal ratings and category tags.

- **⏱️ Timed Quiz Engine (`/quiz/[id]`)**:
  - Top bar countdown timer MM:SS with critical warning (<2 min).
  - "Before you begin" exam rules guidance box.
  - Responsive question navigation (Previous, Next, Mark for review, Clear answer, Submit).
  - Right-hand color-coded Question Palette (Answered green, Not answered grey, Marked orange, Not visited white).
  - Auto-submission on timer expiration and LocalStorage state recovery upon refresh.
  - Anti-cheat prevention: right-click and copy-paste-cut disabled.

- **📊 Comprehensive Results & Review (`/result/[attemptId]`)**:
  - Score breakdown circle, accuracy percentage, time spent, and pass/fail badge.
  - Complete question-by-question review with user answer, correct answer, and detailed explanations.

- **📜 Verifiable Credentials (`/certificate/[id]` & `/verify/[code]`)**:
  - Udemy-style A4 landscape certificate with gold ornate border, official seal, and digital signature.
  - Vector PDF generation and download via `@react-pdf/renderer`.
  - Dynamic QR Code linking directly to `/verify/[code]` on `QuizzyLearn.com`.
  - Standalone credential verification portal at `/verify`.

- **🏢 Organization & Admin System (`/organization` & `/admin`)**:
  - Organization registration portal with pending approval workflow.
  - Organization management dashboard (invite members by email, manage quizzes, promotions).
  - Super Admin panel with role-based access control (403 for unauthorized users) to approve/reject organizations, moderate quizzes, and inspect user feedbacks.

---

## 🛠️ Tech Stack

- **Framework**: [Next.js 14](https://nextjs.org/) (App Router, Server & Client Components)
- **Language**: [TypeScript](https://www.typescriptlang.org/) (Strict typing)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/)
- **Database & ORM**: [Prisma ORM](https://www.prisma.io/) with [PostgreSQL (Supabase)](https://supabase.com/)
- **Authentication**: [Supabase Auth](https://supabase.com/auth) + Role-Based Access Control
- **PDF Generation**: [@react-pdf/renderer](https://react-pdf.org/)
- **QR Engine**: [qrcode.react](https://github.com/zpao/qrcode.react)

---

## 🚀 Local Development Setup

### 1. Prerequisites
- Node.js 18.17+ or 20.x
- npm or yarn

### 2. Clone and Install Dependencies
```bash
git clone https://github.com/your-username/quizzy-learning-app.git
cd quizzy-learning-app
npm install
```

### 3. Setup Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Fill in your Supabase project credentials and PostgreSQL database connection strings:
```env
NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"

DATABASE_URL="postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres?pgbouncer=true&connection_limit=1"
DIRECT_URL="postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres"

NEXTAUTH_SECRET="your-secure-secret-key"
NEXTAUTH_URL="http://localhost:3000"
```

### 4. Database Migrations & Seeding
Push the schema to your database and seed initial test data (Vijay Classes partner + 13 standard quizzes):
```bash
# Push schema migrations
npx prisma db push

# Seed initial organization and quizzes
node prisma/seed.mjs
```

### 5. Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🧪 Running Tests & Regression Suite

Run the full end-to-end automated regression test suite covering Phase 1 through Phase 5 (30 comprehensive test cases):
```bash
# Run full automated regression suite
node scripts/test-phase5.mjs
```

Run production build check (0 errors required):
```bash
npm run build
```

---

## 🚢 Production Deployment to Vercel

Follow the step-by-step checklist below to deploy Quizzy to production on Vercel:

### Step 1: Push Repository to GitHub
Ensure all changes are committed and pushed to your remote repository:
```bash
git add .
git commit -m "feat: complete Phase 6 deployment and final QA"
git push origin main
```

### Step 2: Import Project in Vercel
1. Log in to [Vercel Dashboard](https://vercel.com/).
2. Click **"Add New..."** > **"Project"**.
3. Import your `quizzy-learning-app` GitHub repository.
4. Select **Next.js** as Framework Preset.

### Step 3: Configure Environment Variables in Vercel
Add the following environment variables under **Project Settings > Environment Variables**:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `DATABASE_URL` (use your Supabase transaction pooler URI with pgbouncer)
- `DIRECT_URL` (use direct Supabase PostgreSQL connection URI)
- `NEXTAUTH_SECRET` (generate with `openssl rand -base64 32`)
- `NEXTAUTH_URL` (e.g. `https://quizzylearn.com`)

### Step 4: Run Production Database Migration
Run migration against the production Supabase database:
```bash
npx prisma db push
node prisma/seed.mjs
```

### Step 5: Deploy & Smoke Test Production URL
Once Vercel finishes the build:
1. **Home (`/`)**: Verify Hero, Live partner offers, Learning Partners, and Feedback Carousel.
2. **Marketplace (`/marketplace`)**: Verify search, language toggle, and 13 quizzes.
3. **Take Quiz (`/quiz/[id]`)**: Verify timer countdown, radio cards, question palette, and auto-submit.
4. **Results (`/result/[attemptId]`)**: Verify score circle, pass/fail badge, and review list.
5. **Certificate (`/certificate/[id]`)**: Verify Udemy-style certificate, QR code, and PDF download.
6. **Verification (`/verify/[code]`)**: Test QR link / manual verification for `VALID` and fake code for `INVALID`.
7. **Organization (`/organization/register` & `/organization/dashboard`)**: Verify member invite and partner quizzes.
8. **Admin (`/admin`)**: Verify approval controls and non-admin 403 protection.

---

## 📄 License
This project is licensed under the MIT License.
