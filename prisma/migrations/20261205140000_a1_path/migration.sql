-- The A1 path (PRD §8ج, DECISIONS.md 5 Dec 2026): its lessons, each learner's finished lessons and the owner's pictures.

-- AlterEnum
ALTER TYPE "prompt_kind" ADD VALUE 'P-A';

-- CreateTable
CREATE TABLE "path_lesson" (
    "id" SERIAL NOT NULL,
    "language" VARCHAR(8) NOT NULL,
    "status" "content_status" NOT NULL DEFAULT 'draft',
    "suspended" BOOLEAN NOT NULL DEFAULT false,
    "prompt_version" TEXT,
    "model_name" TEXT,
    "import_batch_id" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "code" TEXT NOT NULL,
    "order_no" INTEGER NOT NULL,
    "unit_no" INTEGER NOT NULL,
    "lesson_no" INTEGER NOT NULL,
    "title_fa" TEXT NOT NULL,
    "body" JSONB NOT NULL,

    CONSTRAINT "path_lesson_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "path_state" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "lesson_id" INTEGER NOT NULL,
    "done_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "path_state_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content_image" (
    "id" SERIAL NOT NULL,
    "language" VARCHAR(8) NOT NULL,
    "slot" TEXT NOT NULL,
    "file_path" TEXT NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "uploaded_by" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "content_image_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "path_lesson_language_code_key" ON "path_lesson"("language", "code");
CREATE INDEX "path_lesson_language_order_no_idx" ON "path_lesson"("language", "order_no");
CREATE UNIQUE INDEX "path_state_user_id_lesson_id_key" ON "path_state"("user_id", "lesson_id");
CREATE UNIQUE INDEX "content_image_language_slot_key" ON "content_image"("language", "slot");

-- AddForeignKey
ALTER TABLE "path_state" ADD CONSTRAINT "path_state_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- The learner's content reads both tables (content_version, 5 Dec 2026).
CREATE TRIGGER "content_version" AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON "path_lesson" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
CREATE TRIGGER "content_version" AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON "content_image" FOR EACH STATEMENT EXECUTE FUNCTION "content_version_bump"();
