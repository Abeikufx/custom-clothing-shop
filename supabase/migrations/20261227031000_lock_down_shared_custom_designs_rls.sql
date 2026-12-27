-- Sync with production: shared studio designs are readable only through the share-token RPC.
DROP POLICY IF EXISTS "Anyone can view shared studio designs" ON public.custom_designs;
REVOKE SELECT ON public.custom_designs FROM anon;
