-- Add the document-backed Business Assurance Officer role without granting manager permissions.
BEGIN;
ALTER TABLE public.sjm_journey_participants
  DROP CONSTRAINT IF EXISTS sjm_journey_participants_duty_role_check;
ALTER TABLE public.sjm_journey_participants
  ADD CONSTRAINT sjm_journey_participants_duty_role_check
  CHECK (duty_role IN (
    'driver',
    'backup_driver',
    'cpo',
    'meet_greet',
    'security_escort',
    'business_assurance_officer',
    'dispatcher'
  ));
COMMIT;
