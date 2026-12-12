-- Restore the demo workspace RPC boundary.
--
-- The public RPC is the only entry point used by the anonymous demo client.
-- It must run as its trusted owner so it can invoke the private implementation.
-- The implementation independently validates auth.uid() and the is_anonymous JWT
-- claim, and has a fixed safe search_path. Keep this wrapper's search_path fixed
-- as well; the private function is schema-qualified below.
CREATE OR REPLACE FUNCTION public.start_demo_workspace()
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
  SELECT private.start_demo_workspace_internal();
$function$;

COMMENT ON FUNCTION public.start_demo_workspace() IS
  'Creates an isolated demo workspace for an authenticated anonymous demo session.';
