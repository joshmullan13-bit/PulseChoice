/*
# Migrate AETHER schema to per-user (multi-tenant)

## Overview
The app now requires sign-in (needed for Stripe checkout). This migration:
1. Adds `user_id` to `executions`, `agents`, and `app_config` tables (nullable first, then NOT NULL).
2. Deletes old seed data that has no owner.
3. Replaces all anon-level RLS policies with owner-scoped authenticated policies.
4. Drops the single-row constraint on `app_config` so each user can have their own row.

## Modified Tables
- `executions`: Added `user_id uuid` referencing auth.users.
- `agents`: Added `user_id uuid` referencing auth.users.
- `app_config`: Added `user_id uuid`, dropped single_row CHECK, added UNIQUE on user_id.

## Security
- All policies replaced with owner-scoped authenticated CRUD (4 per table).
- anon role no longer has access (app requires sign-in).
*/

-- Step 1: Add user_id columns as nullable
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'executions' AND column_name = 'user_id') THEN
    ALTER TABLE executions ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'agents' AND column_name = 'user_id') THEN
    ALTER TABLE agents ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'app_config' AND column_name = 'user_id') THEN
    ALTER TABLE app_config ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Step 2: Delete old seed data that has no owner
DELETE FROM executions WHERE user_id IS NULL;
DELETE FROM agents WHERE user_id IS NULL;
DELETE FROM app_config WHERE user_id IS NULL;

-- Step 3: Set columns to NOT NULL with DEFAULT auth.uid()
ALTER TABLE executions ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE executions ALTER COLUMN user_id SET DEFAULT auth.uid();

ALTER TABLE agents ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE agents ALTER COLUMN user_id SET DEFAULT auth.uid();

ALTER TABLE app_config ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE app_config ALTER COLUMN user_id SET DEFAULT auth.uid();

-- Step 4: Drop single_row constraint on app_config
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'single_row' AND table_name = 'app_config') THEN
    ALTER TABLE app_config DROP CONSTRAINT single_row;
  END IF;
END $$;

-- Step 5: Add unique constraint on app_config(user_id)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'app_config_user_id_key' AND table_name = 'app_config') THEN
    ALTER TABLE app_config ADD CONSTRAINT app_config_user_id_key UNIQUE (user_id);
  END IF;
END $$;

-- Step 6: Replace policies on executions
DROP POLICY IF EXISTS "anon_select_executions" ON executions;
DROP POLICY IF EXISTS "anon_insert_executions" ON executions;
DROP POLICY IF EXISTS "anon_update_executions" ON executions;
DROP POLICY IF EXISTS "anon_delete_executions" ON executions;

CREATE POLICY "select_own_executions" ON executions FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_executions" ON executions FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_executions" ON executions FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_executions" ON executions FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Step 7: Replace policies on agents
DROP POLICY IF EXISTS "anon_select_agents" ON agents;
DROP POLICY IF EXISTS "anon_insert_agents" ON agents;
DROP POLICY IF EXISTS "anon_update_agents" ON agents;
DROP POLICY IF EXISTS "anon_delete_agents" ON agents;

CREATE POLICY "select_own_agents" ON agents FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_agents" ON agents FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_agents" ON agents FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_agents" ON agents FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Step 8: Replace policies on app_config
DROP POLICY IF EXISTS "anon_select_app_config" ON app_config;
DROP POLICY IF EXISTS "anon_insert_app_config" ON app_config;
DROP POLICY IF EXISTS "anon_update_app_config" ON app_config;
DROP POLICY IF EXISTS "anon_delete_app_config" ON app_config;

CREATE POLICY "select_own_app_config" ON app_config FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_app_config" ON app_config FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_app_config" ON app_config FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_app_config" ON app_config FOR DELETE
  TO authenticated USING (auth.uid() = user_id);
