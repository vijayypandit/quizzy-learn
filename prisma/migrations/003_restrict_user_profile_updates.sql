-- Limit self-service profile updates to presentation fields only.
-- Role, status, and organization membership changes must go through trusted server code.

REVOKE UPDATE ON TABLE "public"."users" FROM PUBLIC, anon, authenticated;
REVOKE UPDATE (
  "id", "name", "email", "role", "status", "language", "avatarUrl", "orgId", "createdAt"
) ON TABLE "public"."users" FROM PUBLIC, anon, authenticated;
GRANT UPDATE ("name", "language", "avatarUrl")
  ON TABLE "public"."users" TO authenticated;

DROP POLICY IF EXISTS "users_update_own_or_admin" ON "public"."users";
CREATE POLICY "users_update_own_or_admin" ON "public"."users"
  FOR UPDATE
  USING (
    id = (SELECT auth.uid())::text
    OR public.current_user_role() = 'SUPER_ADMIN'
  )
  WITH CHECK (
    public.current_user_role() = 'SUPER_ADMIN'
    OR (
      id = (SELECT auth.uid())::text
      AND role::text = public.current_user_role()
      AND status = 'ACTIVE'
    )
  );
