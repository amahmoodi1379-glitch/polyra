-- «خطاها»: which rows the owner has already copied for Claude Code (DECISIONS.md, 3 Dec 2026).
ALTER TABLE "error_log" ADD COLUMN "copied_at" TIMESTAMPTZ(3);

-- The page asks for the rows not copied yet on every visit.
CREATE INDEX "error_log_not_copied_idx" ON "error_log" ("ts") WHERE "copied_at" IS NULL;
