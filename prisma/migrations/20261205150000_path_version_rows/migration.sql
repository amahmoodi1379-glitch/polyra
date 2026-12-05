-- The A1 path's two content tables raise the content version the same way as the others since the second look of
-- 5 Dec 2026 (20261205130000_content_version_rows): only a row in, out or really changed, and emptying the table.

DROP TRIGGER IF EXISTS "content_version" ON "path_lesson";
DROP TRIGGER IF EXISTS "content_version" ON "content_image";

CREATE TRIGGER "content_version" AFTER INSERT OR DELETE ON "path_lesson" FOR EACH ROW EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_truncate" AFTER TRUNCATE ON "path_lesson" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_update" AFTER UPDATE ON "path_lesson" FOR EACH ROW
  WHEN ((to_jsonb(OLD) - 'updated_at') IS DISTINCT FROM (to_jsonb(NEW) - 'updated_at'))
  EXECUTE FUNCTION "content_version_bump"();

CREATE TRIGGER "content_version" AFTER INSERT OR DELETE ON "content_image" FOR EACH ROW EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_truncate" AFTER TRUNCATE ON "content_image" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_update" AFTER UPDATE ON "content_image" FOR EACH ROW
  WHEN (to_jsonb(OLD) IS DISTINCT FROM to_jsonb(NEW))
  EXECUTE FUNCTION "content_version_bump"();
