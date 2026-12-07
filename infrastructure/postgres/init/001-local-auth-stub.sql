-- Local standalone PostgreSQL compatibility only. Never run against Supabase-managed auth.
CREATE SCHEMA IF NOT EXISTS auth;
CREATE TABLE IF NOT EXISTS auth.users (id UUID PRIMARY KEY);
