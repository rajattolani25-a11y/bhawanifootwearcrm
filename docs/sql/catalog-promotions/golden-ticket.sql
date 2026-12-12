-- Existing Promotions & Sale installations only. Preserve the installed save logic.
DO $patch$
DECLARE
  body text := pg_get_functiondef('public.save_catalog_promotion(jsonb,jsonb)'::regprocedure);
  old_rule text := $r$coalesce(slot->>'layout','') NOT IN ('classic','split')$r$;
  new_rule text := $r$coalesce(slot->>'layout','') NOT IN ('classic','split','golden')$r$;
BEGIN
  IF strpos(body,new_rule)>0 THEN RETURN; END IF;
  IF strpos(body,old_rule)=0 THEN
    RAISE EXCEPTION 'Unexpected promotion layout validation. No changes made.';
  END IF;
  EXECUTE replace(body,old_rule,new_rule);
END
$patch$;
