-- Run ONCE as the Postgres superuser, on your main server:
--   sudo -u postgres psql -f sql/setup-database.sql
-- Change the password below first, then put the same value in backend/.env as DATABASE_URL.

CREATE ROLE sangbe LOGIN PASSWORD 'CHANGE_THIS_PASSWORD';
CREATE DATABASE sangbe OWNER sangbe;
