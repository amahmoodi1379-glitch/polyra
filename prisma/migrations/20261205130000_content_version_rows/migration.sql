-- The content version moves only when a row really changed (DECISIONS.md, 5 Dec 2026, second look). The first
-- triggers ran once per statement, and Postgres runs a statement trigger even when the statement touched no row: a
-- start-up check of the content packs that changed nothing still raised the version about 80 times, and the app read
-- every language again each time. Now each row in, out or changed raises it (once per transaction, as before), an
-- update that leaves a row as it was does not, and emptying a table still does.

DROP TRIGGER IF EXISTS "content_version" ON "sentence_word";
DROP TRIGGER IF EXISTS "content_version" ON "sentence_target";
DROP TRIGGER IF EXISTS "content_version" ON "grammar_unit";
DROP TRIGGER IF EXISTS "content_version" ON "transform_item";
DROP TRIGGER IF EXISTS "content_version" ON "translate_item";
DROP TRIGGER IF EXISTS "content_version" ON "conjugation_table";
DROP TRIGGER IF EXISTS "content_version" ON "question";
DROP TRIGGER IF EXISTS "content_version" ON "dialogue";
DROP TRIGGER IF EXISTS "content_version" ON "errorfix_item";
DROP TRIGGER IF EXISTS "content_version" ON "level_release";
DROP TRIGGER IF EXISTS "content_version" ON "module";
DROP TRIGGER IF EXISTS "content_version" ON "app_setting";
DROP TRIGGER IF EXISTS "content_version" ON "word";
DROP TRIGGER IF EXISTS "content_version" ON "sentence";
DROP TRIGGER IF EXISTS "content_version" ON "text";
DROP TRIGGER IF EXISTS "content_version" ON "phonics_lesson";

-- Rows in or out, and emptying the table.
CREATE TRIGGER "content_version" AFTER INSERT OR DELETE ON "sentence_word" FOR EACH ROW EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_truncate" AFTER TRUNCATE ON "sentence_word" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR DELETE ON "sentence_target" FOR EACH ROW EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_truncate" AFTER TRUNCATE ON "sentence_target" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR DELETE ON "grammar_unit" FOR EACH ROW EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_truncate" AFTER TRUNCATE ON "grammar_unit" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR DELETE ON "transform_item" FOR EACH ROW EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_truncate" AFTER TRUNCATE ON "transform_item" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR DELETE ON "translate_item" FOR EACH ROW EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_truncate" AFTER TRUNCATE ON "translate_item" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR DELETE ON "conjugation_table" FOR EACH ROW EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_truncate" AFTER TRUNCATE ON "conjugation_table" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR DELETE ON "question" FOR EACH ROW EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_truncate" AFTER TRUNCATE ON "question" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR DELETE ON "dialogue" FOR EACH ROW EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_truncate" AFTER TRUNCATE ON "dialogue" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR DELETE ON "errorfix_item" FOR EACH ROW EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_truncate" AFTER TRUNCATE ON "errorfix_item" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR DELETE ON "level_release" FOR EACH ROW EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_truncate" AFTER TRUNCATE ON "level_release" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR DELETE ON "module" FOR EACH ROW EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_truncate" AFTER TRUNCATE ON "module" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR DELETE ON "app_setting" FOR EACH ROW EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_truncate" AFTER TRUNCATE ON "app_setting" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR DELETE ON "word" FOR EACH ROW EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_truncate" AFTER TRUNCATE ON "word" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR DELETE ON "sentence" FOR EACH ROW EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_truncate" AFTER TRUNCATE ON "sentence" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR DELETE ON "text" FOR EACH ROW EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_truncate" AFTER TRUNCATE ON "text" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR DELETE ON "phonics_lesson" FOR EACH ROW EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_truncate" AFTER TRUNCATE ON "phonics_lesson" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();

-- A changed row in the tables the machine voice never writes (its updated_at alone is no change). The four tables
-- that hold sound files keep their own update triggers, which also leave out the files.
CREATE TRIGGER "content_version_update" AFTER UPDATE ON "sentence_word" FOR EACH ROW
  WHEN ((to_jsonb(OLD) - 'updated_at') IS DISTINCT FROM (to_jsonb(NEW) - 'updated_at'))
  EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_update" AFTER UPDATE ON "sentence_target" FOR EACH ROW
  WHEN ((to_jsonb(OLD) - 'updated_at') IS DISTINCT FROM (to_jsonb(NEW) - 'updated_at'))
  EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_update" AFTER UPDATE ON "grammar_unit" FOR EACH ROW
  WHEN ((to_jsonb(OLD) - 'updated_at') IS DISTINCT FROM (to_jsonb(NEW) - 'updated_at'))
  EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_update" AFTER UPDATE ON "transform_item" FOR EACH ROW
  WHEN ((to_jsonb(OLD) - 'updated_at') IS DISTINCT FROM (to_jsonb(NEW) - 'updated_at'))
  EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_update" AFTER UPDATE ON "translate_item" FOR EACH ROW
  WHEN ((to_jsonb(OLD) - 'updated_at') IS DISTINCT FROM (to_jsonb(NEW) - 'updated_at'))
  EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_update" AFTER UPDATE ON "conjugation_table" FOR EACH ROW
  WHEN ((to_jsonb(OLD) - 'updated_at') IS DISTINCT FROM (to_jsonb(NEW) - 'updated_at'))
  EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_update" AFTER UPDATE ON "question" FOR EACH ROW
  WHEN ((to_jsonb(OLD) - 'updated_at') IS DISTINCT FROM (to_jsonb(NEW) - 'updated_at'))
  EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_update" AFTER UPDATE ON "dialogue" FOR EACH ROW
  WHEN ((to_jsonb(OLD) - 'updated_at') IS DISTINCT FROM (to_jsonb(NEW) - 'updated_at'))
  EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_update" AFTER UPDATE ON "errorfix_item" FOR EACH ROW
  WHEN ((to_jsonb(OLD) - 'updated_at') IS DISTINCT FROM (to_jsonb(NEW) - 'updated_at'))
  EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_update" AFTER UPDATE ON "level_release" FOR EACH ROW
  WHEN ((to_jsonb(OLD) - 'updated_at') IS DISTINCT FROM (to_jsonb(NEW) - 'updated_at'))
  EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_update" AFTER UPDATE ON "module" FOR EACH ROW
  WHEN ((to_jsonb(OLD) - 'updated_at') IS DISTINCT FROM (to_jsonb(NEW) - 'updated_at'))
  EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_update" AFTER UPDATE ON "app_setting" FOR EACH ROW
  WHEN ((to_jsonb(OLD) - 'updated_at') IS DISTINCT FROM (to_jsonb(NEW) - 'updated_at'))
  EXECUTE FUNCTION "content_version_bump"();
