ALTER TABLE "public"."attempts"
  ADD COLUMN IF NOT EXISTS "submissionKey" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "attempts_submissionKey_key"
  ON "public"."attempts"("submissionKey");

CREATE INDEX IF NOT EXISTS "idx_attempts_user_quiz"
  ON "public"."attempts"("userId", "quizId");
