-- Administradores criam contas com senha provisória (o cadastro aberto fica desligado na Vercel).
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin INTEGER NOT NULL DEFAULT 0;
