-- Bind v4 Guardian code claims to the Android device that consumed them.
-- This enables the same pending device to retry enrollment polling without
-- allowing the code to be used by a different device.
ALTER TABLE public.enrollment_codes
  ADD COLUMN IF NOT EXISTS used_device_id text;
