-- H1: intentos fallidos de login compartidos entre instancias
CREATE TABLE IF NOT EXISTS login_attempts (
  attempt_key VARCHAR(320) PRIMARY KEY,
  attempts INTEGER NOT NULL DEFAULT 0,
  blocked_until BIGINT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_login_attempts_updated ON login_attempts(updated_at);

-- H1: contadores de rate limiting compartidos
CREATE TABLE IF NOT EXISTS rate_limit_hits (
  bucket_key VARCHAR(320) PRIMARY KEY,
  hits INTEGER NOT NULL DEFAULT 0,
  reset_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rate_limit_hits_reset ON rate_limit_hits(reset_at);

-- H2: tokens de restablecimiento de contraseña (solo hash) e invalidación de sesiones
ALTER TABLE users ADD COLUMN IF NOT EXISTS session_invalidated_at_ms BIGINT;

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash VARCHAR(64) NOT NULL UNIQUE,
  expires_at BIGINT NOT NULL,
  used_at BIGINT,
  requested_ip VARCHAR(64),
  created_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user ON password_reset_tokens(user_id);
