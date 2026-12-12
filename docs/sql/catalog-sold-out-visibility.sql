-- Run in Supabase SQL Editor after the matching catalogue frontend is published.
-- This changes public read visibility only. Archived/hidden products remain excluded;
-- checkout still rejects unavailable stock. No inventory or order records are changed.
BEGIN;

DO $catalog$
DECLARE
  definition text;
  old_filter text := 'and exists (select 1 from public.product_variants v where v.product_id = p.id and v.stock > 0)';
  new_filter text := 'and exists (select 1 from public.product_variants v where v.product_id = p.id)';
BEGIN
  SELECT pg_get_functiondef('public.public_catalog()'::regprocedure) INTO definition;
  IF position(old_filter IN definition) > 0 THEN
    IF (length(definition) - length(replace(definition, old_filter, ''))) <> length(old_filter)
      OR position('p.catalog_visible and p.status' IN definition) = 0 THEN
      RAISE EXCEPTION 'Unexpected public_catalog definition; no change applied';
    END IF;
    EXECUTE replace(definition, old_filter, new_filter);
  ELSIF position(new_filter IN definition) = 0 THEN
    RAISE EXCEPTION 'Unexpected public_catalog definition; no change applied';
  END IF;
END $catalog$;

-- The optional public gallery should be available for the same visible products.
DO $photos$
DECLARE
  definition text;
  old_filter text := 'AND EXISTS (SELECT 1 FROM public.product_variants v WHERE v.product_id = p.id AND v.stock > 0)';
BEGIN
  IF to_regprocedure('public.public_catalog_photos(uuid)') IS NULL THEN RETURN; END IF;
  SELECT pg_get_functiondef('public.public_catalog_photos(uuid)'::regprocedure) INTO definition;
  IF position(old_filter IN definition) > 0 THEN
    IF (length(definition) - length(replace(definition, old_filter, ''))) <> length(old_filter)
      OR position('p.catalog_visible' IN definition) = 0
      OR position('p.status' IN definition) = 0 THEN
      RAISE EXCEPTION 'Unexpected public_catalog_photos definition; no change applied';
    END IF;
    EXECUTE replace(definition, old_filter, '');
  ELSIF position('v.stock > 0' IN definition) > 0 THEN
    RAISE EXCEPTION 'Unexpected public_catalog_photos stock filter; no change applied';
  END IF;
END $photos$;

NOTIFY pgrst, 'reload schema';
COMMIT;

-- Both results should be true. A hidden/archived product must remain absent.
SELECT
  position('and exists (select 1 from public.product_variants v where v.product_id = p.id)' IN
    pg_get_functiondef('public.public_catalog()'::regprocedure)) > 0 AS sold_out_catalog_ready,
  to_regprocedure('public.public_catalog_photos(uuid)') IS NULL OR
    position('v.stock > 0' IN
      pg_get_functiondef(to_regprocedure('public.public_catalog_photos(uuid)'))) = 0 AS sold_out_gallery_ready;
