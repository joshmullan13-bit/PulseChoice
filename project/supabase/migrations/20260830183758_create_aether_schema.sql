/*
# AETHER // PULSECHOICE — Core Schema

## Overview
Single-tenant (no-auth) schema for the AETHER autonomous decision platform.
Stores execution logs, background agent states, and app configuration (wallet metrics, preferences, Pro status).

## New Tables

### executions
- `id` (uuid, PK)
- `title` (text) — action title
- `amount` (numeric) — money involved
- `status` (text) — SUCCESS / AUTO-REFUNDED / EXECUTED
- `category` (text) — sport / travel / capital / nutrition
- `created_at` (timestamptz)

### agents
- `id` (uuid, PK)
- `agent_key` (text, unique) — stable identifier
- `name` (text) — display name
- `status` (text) — Active / Standby
- `detail` (text) — monitoring detail
- `is_active` (boolean)
- `created_at` (timestamptz)

### app_config
- Single-row table (id = 1 enforced by CHECK constraint)
- `money_saved` (numeric) — total money reclaimed
- `hours_saved` (numeric) — total hours saved
- `total_executions` (int) — total actions executed
- `pro_mode` (boolean) — Pro tier status
- `autonomy_level` (int) — 0-100 slider
- `daily_spend_limit` (int) — max daily spend

## Security
- RLS enabled on all tables.
- All tables allow anon + authenticated CRUD (single-tenant, intentionally public data).

## Seed Data
- 4 agents (Court Sniper, Capital Reclamation, Travel Radar, Nutrition Sync)
- 1 app_config row with default metrics
- 5 sample executions for the activity log
*/

-- Executions table
CREATE TABLE IF NOT EXISTS executions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  amount numeric(10,2) DEFAULT 0,
  status text NOT NULL DEFAULT 'SUCCESS',
  category text NOT NULL DEFAULT 'general',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE executions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_executions" ON executions;
CREATE POLICY "anon_select_executions" ON executions FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_executions" ON executions;
CREATE POLICY "anon_insert_executions" ON executions FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_executions" ON executions;
CREATE POLICY "anon_update_executions" ON executions FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_executions" ON executions;
CREATE POLICY "anon_delete_executions" ON executions FOR DELETE
  TO anon, authenticated USING (true);

-- Agents table
CREATE TABLE IF NOT EXISTS agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_key text UNIQUE NOT NULL,
  name text NOT NULL,
  status text NOT NULL DEFAULT 'Active',
  detail text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE agents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_agents" ON agents;
CREATE POLICY "anon_select_agents" ON agents FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_agents" ON agents;
CREATE POLICY "anon_insert_agents" ON agents FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_agents" ON agents;
CREATE POLICY "anon_update_agents" ON agents FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_agents" ON agents;
CREATE POLICY "anon_delete_agents" ON agents FOR DELETE
  TO anon, authenticated USING (true);

-- App config table (single row)
CREATE TABLE IF NOT EXISTS app_config (
  id int PRIMARY KEY DEFAULT 1,
  money_saved numeric(10,2) DEFAULT 482.50,
  hours_saved numeric(10,2) DEFAULT 34.2,
  total_executions int DEFAULT 128,
  pro_mode boolean DEFAULT false,
  autonomy_level int DEFAULT 50,
  daily_spend_limit int DEFAULT 50,
  CONSTRAINT single_row CHECK (id = 1)
);

ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_app_config" ON app_config;
CREATE POLICY "anon_select_app_config" ON app_config FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_app_config" ON app_config;
CREATE POLICY "anon_insert_app_config" ON app_config FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_app_config" ON app_config;
CREATE POLICY "anon_update_app_config" ON app_config FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_app_config" ON app_config;
CREATE POLICY "anon_delete_app_config" ON app_config FOR DELETE
  TO anon, authenticated USING (true);

-- Seed agents
INSERT INTO agents (agent_key, name, status, detail, is_active) VALUES
  ('court_sniper', 'Court & Venue Sniper', 'Active', 'Monitoring 12 Local Venues', true),
  ('capital_reclamation', 'Capital Reclamation Engine', 'Active', 'Scanned 14 Subscriptions', true),
  ('travel_radar', 'Dynamic Travel & Flight Radar', 'Active', 'Budget Baseline £200', true),
  ('nutrition_sync', 'Daily Nutrition & Schedule Sync', 'Standby', 'Awaiting Schedule Input', false)
ON CONFLICT (agent_key) DO NOTHING;

-- Seed app config
INSERT INTO app_config (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- Seed executions
INSERT INTO executions (title, amount, status, category) VALUES
  ('Streaming Reclamation — Netflix Premium', 14.99, 'AUTO-REFUNDED', 'capital'),
  ('Alicante Flight Auto-Reserve', 38.00, 'EXECUTED', 'travel'),
  ('Court Slot Booking — Facility #2', 12.00, 'SUCCESS', 'sport'),
  ('Spotify Family Plan Cancellation', 16.99, 'AUTO-REFUNDED', 'capital'),
  ('Electrolyte Pre-Order — Local Vendor', 3.50, 'SUCCESS', 'nutrition')
ON CONFLICT DO NOTHING;
