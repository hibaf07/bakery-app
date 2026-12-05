-- Login columns (A1). Run once, AFTER schema.sql and seed.sql. Safe to run again.
ALTER TABLE employee ADD COLUMN IF NOT EXISTS username      VARCHAR(50) UNIQUE;
ALTER TABLE employee ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);
ALTER TABLE employee ADD COLUMN IF NOT EXISTS active        BOOLEAN NOT NULL DEFAULT TRUE;

-- Demo logins for the sample staff (password: bakery123)
CREATE EXTENSION IF NOT EXISTS pgcrypto;
UPDATE employee SET username = 'saima',  password_hash = crypt('bakery123', gen_salt('bf', 10))
 WHERE name = 'Saima Rashid' AND password_hash IS NULL;
UPDATE employee SET username = 'ayesha', password_hash = crypt('bakery123', gen_salt('bf', 10))
 WHERE name = 'Ayesha Khan' AND password_hash IS NULL;
UPDATE employee SET username = 'bilal',  password_hash = crypt('bakery123', gen_salt('bf', 10))
 WHERE name = 'Bilal Ahmed' AND password_hash IS NULL;
