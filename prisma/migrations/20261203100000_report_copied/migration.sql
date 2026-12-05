-- A learner's report copied for Claude Code (DECISIONS.md, 3 Dec 2026): the panel no longer changes content.
ALTER TABLE "content_report" ADD COLUMN "copied_at" TIMESTAMPTZ(3);
CREATE INDEX "content_report_not_copied_idx" ON "content_report" ("created_at") WHERE "copied_at" IS NULL;
