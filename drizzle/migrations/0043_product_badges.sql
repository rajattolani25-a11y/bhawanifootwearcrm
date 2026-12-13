BEGIN;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS catalog_badge text
 CHECK (catalog_badge IN ('favourite','customer','loved','popular','almost','last','limited'));
DO $patch$
DECLARE
 d text := pg_get_functiondef('public.public_catalog()'::regprocedure);
 m text := $s$'id', p.id,$s$;
 a text := $s$'badge', p.catalog_badge,$s$;
BEGIN
 IF strpos(d,a)>0 THEN RETURN; END IF;
 IF strpos(d,'''badge''')>0 OR length(d)-length(replace(d,m,''))<>length(m) THEN
  RAISE EXCEPTION 'Unexpected public_catalog definition. No changes applied.';
 END IF;
 EXECUTE replace(d,m,m||' '||a);
END $patch$;
NOTIFY pgrst, 'reload schema';
COMMIT;
