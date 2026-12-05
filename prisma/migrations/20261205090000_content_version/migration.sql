-- The learner's content version (DECISIONS.md, 5 Dec 2026). The app keeps each language's content in memory and
-- reads it again only when this number moves. Every committed write to a table of that content raises it once per
-- transaction, except the machine voice filling in its files (a row whose only change is its sound file, its
-- sentence starts or updated_at), which the app takes in without reading the language again.

-- CreateTable
CREATE TABLE "content_version" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "n" BIGINT NOT NULL DEFAULT 0,
    "changed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "content_version_pkey" PRIMARY KEY ("id")
);

INSERT INTO "content_version" ("id", "n") VALUES (1, 1);

-- Raises the version once per transaction. A plain row (not a sequence), so the new number is seen only when the
-- writes are committed and a read that starts before then never takes the old content for the new version.
CREATE FUNCTION "content_version_bump"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF current_setting('polyra.content_bumped', true) IS DISTINCT FROM 'on' THEN
    INSERT INTO "content_version" ("id", "n", "changed_at") VALUES (1, 1, now())
      ON CONFLICT ("id") DO UPDATE SET "n" = "content_version"."n" + 1, "changed_at" = now();
    PERFORM set_config('polyra.content_bumped', 'on', true);
  END IF;
  RETURN NULL;
END $$;

-- A JSON value without its sound files: every key ending in audio_id, at any depth (a phonics lesson keeps its
-- items' files inside its lists).
CREATE FUNCTION "content_without_audio"(value jsonb) RETURNS jsonb LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
  IF jsonb_typeof(value) = 'object' THEN
    RETURN coalesce((SELECT jsonb_object_agg(key, "content_without_audio"(item)) FROM jsonb_each(value) AS e(key, item) WHERE key NOT LIKE '%audio_id'), '{}'::jsonb);
  ELSIF jsonb_typeof(value) = 'array' THEN
    RETURN coalesce((SELECT jsonb_agg("content_without_audio"(item) ORDER BY position) FROM jsonb_array_elements(value) WITH ORDINALITY AS a(item, position)), '[]'::jsonb);
  END IF;
  RETURN value;
END $$;

-- Tables the machine voice never writes: any write.
CREATE TRIGGER "content_version" AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON "sentence_word" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON "sentence_target" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON "grammar_unit" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON "transform_item" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON "translate_item" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON "conjugation_table" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON "question" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON "dialogue" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON "errorfix_item" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON "level_release" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON "module" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON "app_setting" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();

-- Tables that hold sound files: rows in or out, and any change besides the files.
CREATE TRIGGER "content_version" AFTER INSERT OR DELETE OR TRUNCATE ON "word" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_update" AFTER UPDATE ON "word" FOR EACH ROW
  WHEN ((to_jsonb(OLD) - '{audio_id,human_audio_id,updated_at}'::text[]) IS DISTINCT FROM (to_jsonb(NEW) - '{audio_id,human_audio_id,updated_at}'::text[]))
  EXECUTE FUNCTION "content_version_bump"();

CREATE TRIGGER "content_version" AFTER INSERT OR DELETE OR TRUNCATE ON "sentence" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_update" AFTER UPDATE ON "sentence" FOR EACH ROW
  WHEN ((to_jsonb(OLD) - '{audio_id,human_audio_id,updated_at}'::text[]) IS DISTINCT FROM (to_jsonb(NEW) - '{audio_id,human_audio_id,updated_at}'::text[]))
  EXECUTE FUNCTION "content_version_bump"();

CREATE TRIGGER "content_version" AFTER INSERT OR DELETE OR TRUNCATE ON "text" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_update" AFTER UPDATE ON "text" FOR EACH ROW
  WHEN ((to_jsonb(OLD) - '{audio_id,human_audio_id,sentence_offsets_ms,human_sentence_offsets_ms,updated_at}'::text[])
    IS DISTINCT FROM (to_jsonb(NEW) - '{audio_id,human_audio_id,sentence_offsets_ms,human_sentence_offsets_ms,updated_at}'::text[]))
  EXECUTE FUNCTION "content_version_bump"();

CREATE TRIGGER "content_version" AFTER INSERT OR DELETE OR TRUNCATE ON "phonics_lesson" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version_update" AFTER UPDATE ON "phonics_lesson" FOR EACH ROW
  WHEN ("content_without_audio"(to_jsonb(OLD) - 'updated_at') IS DISTINCT FROM "content_without_audio"(to_jsonb(NEW) - 'updated_at'))
  EXECUTE FUNCTION "content_version_bump"();
