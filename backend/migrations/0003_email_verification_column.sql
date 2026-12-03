DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'users'
      AND column_name = 'email_verified_at'
  ) THEN
    ALTER TABLE public.users ADD COLUMN email_verified_at TIMESTAMP;
    UPDATE public.users
    SET email_verified_at = COALESCE(created_at, NOW());
  END IF;
END $$;
