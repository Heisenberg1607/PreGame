-- Add Firebase Auth UID mapping to existing users.

ALTER TABLE "app_users" ADD COLUMN IF NOT EXISTS "firebase_uid" TEXT;

-- Allow multiple NULLs, but ensure non-NULL values are unique.
CREATE UNIQUE INDEX IF NOT EXISTS "app_users_firebase_uid_key"
ON "app_users"("firebase_uid");

