-- Incremental, idempotent migration for Multi-Role Quiz & Certification Platform
-- Safe for existing tables and data: uses IF NOT EXISTS and never drops tables or deletes rows.

DO $$ BEGIN
  CREATE TYPE "ApprovalStatus" AS ENUM ('PENDING_APPROVAL', 'APPROVED', 'REJECTED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 1. Extend users table
ALTER TABLE "public"."users"
  ADD COLUMN IF NOT EXISTS "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN IF NOT EXISTS "orgId" TEXT;

DO $$ BEGIN
  ALTER TABLE "public"."users"
    ADD CONSTRAINT "users_orgId_fkey"
    FOREIGN KEY ("orgId") REFERENCES "public"."organizations"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 2. Extend organizations table
ALTER TABLE "public"."organizations"
  ADD COLUMN IF NOT EXISTS "purpose" TEXT;

-- 3. Extend quizzes table
ALTER TABLE "public"."quizzes"
  ADD COLUMN IF NOT EXISTS "instructions" TEXT,
  ADD COLUMN IF NOT EXISTS "negativeMarking" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "negativeMarksPerWrong" DOUBLE PRECISION NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "approvalStatus" "ApprovalStatus" NOT NULL DEFAULT 'APPROVED',
  ADD COLUMN IF NOT EXISTS "rejectionReason" TEXT,
  ADD COLUMN IF NOT EXISTS "certificateEnabled" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "maxMarks" INTEGER;

-- 4. Extend attempts table (lossless integer -> double precision for negative marking)
ALTER TABLE "public"."attempts"
  ALTER COLUMN "score" TYPE DOUBLE PRECISION USING "score"::DOUBLE PRECISION,
  ALTER COLUMN "total" TYPE DOUBLE PRECISION USING "total"::DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "timeSpentSeconds" INTEGER NOT NULL DEFAULT 0;

-- 5. Performance indexes on foreign keys and filter columns
CREATE INDEX IF NOT EXISTS "idx_users_orgId" ON "public"."users"("orgId");
CREATE INDEX IF NOT EXISTS "idx_users_role" ON "public"."users"("role");
CREATE INDEX IF NOT EXISTS "idx_quizzes_creatorId" ON "public"."quizzes"("creatorId");
CREATE INDEX IF NOT EXISTS "idx_quizzes_orgId" ON "public"."quizzes"("orgId");
CREATE INDEX IF NOT EXISTS "idx_quizzes_approval_status" ON "public"."quizzes"("approvalStatus", "status");
CREATE INDEX IF NOT EXISTS "idx_questions_quizId" ON "public"."questions"("quizId");
CREATE INDEX IF NOT EXISTS "idx_attempts_userId" ON "public"."attempts"("userId");
CREATE INDEX IF NOT EXISTS "idx_attempts_quizId" ON "public"."attempts"("quizId");
CREATE INDEX IF NOT EXISTS "idx_certificates_userId" ON "public"."certificates"("userId");

-- 6. Helper function for RLS role checks (SECURITY DEFINER avoids infinite recursion on users table)
CREATE OR REPLACE FUNCTION "public"."current_user_role"()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role::text FROM public.users WHERE id = (SELECT auth.uid())::text LIMIT 1;
$$;

-- 7. Enable & configure RLS policies across all 7 tables
ALTER TABLE "public"."users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."organizations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."quizzes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."questions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."attempts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."certificates" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."feedbacks" ENABLE ROW LEVEL SECURITY;

-- Users policies
DROP POLICY IF EXISTS "users_select_own_or_admin" ON "public"."users";
CREATE POLICY "users_select_own_or_admin" ON "public"."users"
  FOR SELECT USING (
    id = (SELECT auth.uid())::text
    OR public.current_user_role() = 'SUPER_ADMIN'
  );

DROP POLICY IF EXISTS "users_insert_self" ON "public"."users";
CREATE POLICY "users_insert_self" ON "public"."users"
  FOR INSERT WITH CHECK (
    id = (SELECT auth.uid())::text
    AND role IN ('LEARNER', 'CREATOR', 'ORG_ADMIN')
  );

DROP POLICY IF EXISTS "users_update_own_or_admin" ON "public"."users";
CREATE POLICY "users_update_own_or_admin" ON "public"."users"
  FOR UPDATE USING (
    id = (SELECT auth.uid())::text
    OR public.current_user_role() = 'SUPER_ADMIN'
  );

-- Organizations policies
DROP POLICY IF EXISTS "orgs_select_public_approved" ON "public"."organizations";
CREATE POLICY "orgs_select_public_approved" ON "public"."organizations"
  FOR SELECT USING (
    status = 'APPROVED'
    OR "createdById" = (SELECT auth.uid())::text
    OR public.current_user_role() = 'SUPER_ADMIN'
  );

DROP POLICY IF EXISTS "orgs_insert_authenticated" ON "public"."organizations";
CREATE POLICY "orgs_insert_authenticated" ON "public"."organizations"
  FOR INSERT WITH CHECK (
    "createdById" = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "orgs_update_owner_or_admin" ON "public"."organizations";
CREATE POLICY "orgs_update_owner_or_admin" ON "public"."organizations"
  FOR UPDATE USING (
    "createdById" = (SELECT auth.uid())::text
    OR public.current_user_role() = 'SUPER_ADMIN'
  );

-- Quizzes policies
DROP POLICY IF EXISTS "quizzes_select_policy" ON "public"."quizzes";
CREATE POLICY "quizzes_select_policy" ON "public"."quizzes"
  FOR SELECT USING (
    (status = 'PUBLISHED' AND "approvalStatus" = 'APPROVED')
    OR "creatorId" = (SELECT auth.uid())::text
    OR public.current_user_role() = 'SUPER_ADMIN'
  );

DROP POLICY IF EXISTS "quizzes_insert_teacher_or_admin" ON "public"."quizzes";
CREATE POLICY "quizzes_insert_teacher_or_admin" ON "public"."quizzes"
  FOR INSERT WITH CHECK (
    "creatorId" = (SELECT auth.uid())::text
    AND public.current_user_role() IN ('CREATOR', 'ORG_ADMIN', 'SUPER_ADMIN')
  );

DROP POLICY IF EXISTS "quizzes_update_owner_or_admin" ON "public"."quizzes";
CREATE POLICY "quizzes_update_owner_or_admin" ON "public"."quizzes"
  FOR UPDATE USING (
    "creatorId" = (SELECT auth.uid())::text
    OR public.current_user_role() = 'SUPER_ADMIN'
  );

-- Questions policies
DROP POLICY IF EXISTS "questions_select_policy" ON "public"."questions";
CREATE POLICY "questions_select_policy" ON "public"."questions"
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.quizzes q
      WHERE q.id = "quizId"
        AND (
          (q.status = 'PUBLISHED' AND q."approvalStatus" = 'APPROVED')
          OR q."creatorId" = (SELECT auth.uid())::text
          OR public.current_user_role() = 'SUPER_ADMIN'
        )
    )
  );

DROP POLICY IF EXISTS "questions_modify_owner_or_admin" ON "public"."questions";
CREATE POLICY "questions_modify_owner_or_admin" ON "public"."questions"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.quizzes q
      WHERE q.id = "quizId"
        AND (q."creatorId" = (SELECT auth.uid())::text OR public.current_user_role() = 'SUPER_ADMIN')
    )
  );

-- Attempts policies
DROP POLICY IF EXISTS "attempts_select_policy" ON "public"."attempts";
CREATE POLICY "attempts_select_policy" ON "public"."attempts"
  FOR SELECT USING (
    "userId" = (SELECT auth.uid())::text
    OR EXISTS (
      SELECT 1 FROM public.quizzes q
      WHERE q.id = "quizId" AND q."creatorId" = (SELECT auth.uid())::text
    )
    OR public.current_user_role() = 'SUPER_ADMIN'
  );

DROP POLICY IF EXISTS "attempts_insert_self" ON "public"."attempts";
CREATE POLICY "attempts_insert_self" ON "public"."attempts"
  FOR INSERT WITH CHECK (
    "userId" = (SELECT auth.uid())::text
  );

-- Certificates policies (public verification by certificateCode supported)
DROP POLICY IF EXISTS "certificates_select_public" ON "public"."certificates";
CREATE POLICY "certificates_select_public" ON "public"."certificates"
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "certificates_insert_self_or_admin" ON "public"."certificates";
CREATE POLICY "certificates_insert_self_or_admin" ON "public"."certificates"
  FOR INSERT WITH CHECK (
    "userId" = (SELECT auth.uid())::text
    OR public.current_user_role() = 'SUPER_ADMIN'
  );

-- Feedbacks policies
DROP POLICY IF EXISTS "feedbacks_select_public" ON "public"."feedbacks";
CREATE POLICY "feedbacks_select_public" ON "public"."feedbacks"
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "feedbacks_insert_auth" ON "public"."feedbacks";
CREATE POLICY "feedbacks_insert_auth" ON "public"."feedbacks"
  FOR INSERT WITH CHECK (
    "userId" = (SELECT auth.uid())::text
    OR public.current_user_role() IS NOT NULL
  );
