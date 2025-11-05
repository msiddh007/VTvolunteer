CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1) Create the unified accounts table (idempotent)
CREATE TABLE IF NOT EXISTS user_accounts (
  id SERIAL PRIMARY KEY,
  student_id INT REFERENCES students(student_id) ON DELETE CASCADE,
  supervisor_id INT REFERENCES supervisors(supervisor_id) ON DELETE CASCADE,
  hashed_password VARCHAR(256) NOT NULL,
  password_algo VARCHAR(32) NOT NULL DEFAULT 'bcrypt',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- Ensure exactly one of student_id or supervisor_id is set
  CONSTRAINT one_owner CHECK (
    (student_id IS NOT NULL AND supervisor_id IS NULL)
    OR (student_id IS NULL AND supervisor_id IS NOT NULL)
  )
);

-- 2) Enforce one account per student / supervisor
-- Add UNIQUE constraints, but only for non-null values — in Postgres a UNIQUE on a column with NULLs allows multiple NULLs,
-- so these constraints work as intended because only one of the two will be non-null per row (enforced by check).
CREATE UNIQUE INDEX IF NOT EXISTS ux_user_accounts_student ON user_accounts (student_id) WHERE student_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS ux_user_accounts_supervisor ON user_accounts (supervisor_id) WHERE supervisor_id IS NOT NULL;

-- 3) Trigger function to update updated_at on each modification
CREATE OR REPLACE FUNCTION user_accounts_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4) Create trigger (drop existing trigger first if it exists to be idempotent)
DROP TRIGGER IF EXISTS trg_user_accounts_updated_at ON user_accounts;
CREATE TRIGGER trg_user_accounts_updated_at
BEFORE UPDATE ON user_accounts
FOR EACH ROW
EXECUTE FUNCTION user_accounts_set_updated_at();

-- 5) (Optional) DB-side hashing trigger using pgcrypto (NOT recommended for new systems;
-- prefer hashing in the application with Argon2/bcrypt and store the resulting hash)
-- This trigger will hash the provided plaintext in hashed_password if it does not already look like a bcrypt hash.
CREATE OR REPLACE FUNCTION user_accounts_hash_on_write()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    IF NEW.hashed_password IS NULL THEN
      RAISE EXCEPTION 'hashed_password cannot be null';
    END IF;

    -- Heuristic: skip hashing if it already looks like a bcrypt hash ($2a$/$2b$/$2y$) or argon2 ($argon2i$ / $argon2id$)
    IF NOT (NEW.hashed_password LIKE '$2a$%' OR NEW.hashed_password LIKE '$2b$%' OR NEW.hashed_password LIKE '$2y$%' OR NEW.hashed_password LIKE '$argon2%') THEN
      -- Hash using bcrypt with cost 12
      NEW.hashed_password := crypt(NEW.hashed_password, gen_salt('bf', 12));
      NEW.password_algo := 'bcrypt';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Attach hashing trigger (optional)
DROP TRIGGER IF EXISTS trg_user_accounts_hash ON user_accounts;
CREATE TRIGGER trg_user_accounts_hash
BEFORE INSERT OR UPDATE OF hashed_password ON user_accounts
FOR EACH ROW
EXECUTE FUNCTION user_accounts_hash_on_write();