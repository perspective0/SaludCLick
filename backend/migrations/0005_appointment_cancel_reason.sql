-- Motivo de cancelación de citas: antes se recibía en el body y se descartaba.
ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS canceled_reason text;
