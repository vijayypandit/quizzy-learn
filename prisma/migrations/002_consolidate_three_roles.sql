-- Migration 002: Consolidate UserRole enum to the 3 required application roles
-- (LEARNER = Student, CREATOR = Teacher / Institute, SUPER_ADMIN = Admin)
-- Safe for existing records: migrates any ORG_ADMIN users to CREATOR before updating enum.

-- 1. Migrate existing ORG_ADMIN users to CREATOR
UPDATE "public"."users" SET role = 'CREATOR' WHERE role::text = 'ORG_ADMIN';

-- 2. Drop RLS policies that depend on role enum/literals before altering column type
DROP POLICY IF EXISTS "users_insert_self" ON "public"."users";
DROP POLICY IF EXISTS "quizzes_insert_teacher_or_admin" ON "public"."quizzes";

-- 3. Replace UserRole enum safely without dropping tables or losing data
ALTER TABLE "public"."users" ALTER COLUMN role DROP DEFAULT;
ALTER TYPE "public"."UserRole" RENAME TO "UserRole_old";
CREATE TYPE "public"."UserRole" AS ENUM ('LEARNER', 'CREATOR', 'SUPER_ADMIN');
ALTER TABLE "public"."users"
  ALTER COLUMN role TYPE "public"."UserRole" USING role::text::"public"."UserRole";
ALTER TABLE "public"."users" ALTER COLUMN role SET DEFAULT 'LEARNER'::"public"."UserRole";
DROP TYPE "public"."UserRole_old";

-- 4. Recreate RLS policies using the 3 consolidated roles
CREATE POLICY "users_insert_self" ON "public"."users"
  FOR INSERT WITH CHECK (
    id = (SELECT auth.uid())::text
    AND role IN ('LEARNER', 'CREATOR')
  );

CREATE POLICY "quizzes_insert_teacher_or_admin" ON "public"."quizzes"
  FOR INSERT WITH CHECK (
    "creatorId" = (SELECT auth.uid())::text
    AND public.current_user_role() IN ('CREATOR', 'SUPER_ADMIN')
  );
