import type { Prisma } from "@/generated/prisma/client";
import { dropUnusedSentences } from "../library/status";
import { problem, type Problem } from "../problems";
import { emptyRound } from "../report";
import { loadVocabulary } from "../vocabulary";
import type { PathRecord, PathSentence } from "../packs/path";
import { mapSentence, storeSentence } from "./sentence-store";
import { lessonSentences, pathSentenceIds, type StoredPathSentence } from "./path-body";
import { params, trace } from "./shared";
import type { ContentKind, Tx } from "./types";

/**
 * A lesson of the A1 path (P-A, PRD §8ج), only from the content pack (`packs/path.ts` builds and checks it; the panel
 * makes none). Every sentence of the lesson is stored like any other sentence, with its words and its sound, and the
 * lesson's `body` keeps the record with each sentence replaced by its id. The lesson is published at once: who sees the
 * path at all is `content/<language>/path/release.json` (`path.release.<language>`).
 */

type PathParams = { code: string; order_no: number };

type Stored<T> = T extends PathSentence ? StoredPathSentence : T extends (infer U)[] ? Stored<U>[] : T extends object ? { [K in keyof T]: Stored<T[K]> } : T;
/** `path_lesson.body`. */
export type PathBody = Omit<Stored<PathRecord>, "chunks"> & { chunks: { code: string; word_id: number; say: StoredPathSentence; use_fa?: string | null; tip_fa: string | null }[] };

const isSentence = (value: unknown): value is PathSentence =>
  !!value && typeof value === "object" && typeof (value as PathSentence).text === "string" && Array.isArray((value as PathSentence).tokens);

export const pathLessons: ContentKind = {
  kind: "P_A",
  template: "",
  rootKey: "lesson",
  parts: [{ key: "lesson", single: true }],

  async plan() {
    return { nothing: "درس‌های مسیر A1 فقط از فایل‌های محتوا می‌آیند." };
  },

  async importRecords(tx: Tx, batch, records, _parts, by, mode) {
    const round = emptyRound();
    const { code, order_no } = params<PathParams>(batch);
    const vocabulary = await loadVocabulary(tx, batch.language);
    const seen = new Map<string, number>();
    for (const raw of records) {
      const record = raw as PathRecord;
      const reject = (problems: Problem[]) => round.rejected.push({ label: code, record: raw, problems, part: "lesson" });
      if (!record || record.code !== code) {
        reject([problem("targetUnknown", { code })]);
        continue;
      }
      // Each sentence's words, then the chunks' words: the lesson waits until every one is in.
      const sentences = lessonSentences(record, isSentence);
      const mapped = sentences.map((sentence) => mapSentence(sentence, vocabulary));
      const problems = mapped.flatMap((item) => item.problems);
      const chunkIds = record.chunks.map((chunk) => vocabulary.byCode(chunk.code)?.id ?? null);
      record.chunks.forEach((chunk, k) => {
        if (chunkIds[k] === null) problems.push(problem("targetUnknown", { code: chunk.code }));
      });
      if (problems.length > 0) {
        reject(problems);
        continue;
      }

      const ids = new Map<PathSentence, number>();
      for (const [k, sentence] of sentences.entries()) {
        const stored = await storeSentence(tx, batch, { sentence, rows: mapped[k].rows!, vocabulary, level: "A1", label: code }, round, seen, { sync: Boolean(mode?.sync), by });
        ids.set(sentence, stored.id);
      }
      const store = (value: unknown): unknown => {
        if (isSentence(value)) return { sentence_id: ids.get(value)!, role: value.role, bank: value.bank } satisfies StoredPathSentence;
        if (Array.isArray(value)) return value.map(store);
        if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, store(item)]));
        return value;
      };
      const body = store(record) as PathBody;
      body.chunks = body.chunks.map((chunk, k) => ({ ...chunk, word_id: chunkIds[k]! }));
      const data = {
        order_no,
        unit_no: record.unit.no,
        lesson_no: record.no,
        title_fa: record.title_fa,
        body: body as unknown as Prisma.InputJsonValue,
        status: "published" as const,
        ...trace(batch),
      };
      const existing = await tx.pathLesson.findUnique({ where: { language_code: { language: batch.language, code } } });
      let saved;
      if (existing) {
        saved = await tx.pathLesson.update({ where: { id: existing.id }, data });
        const now = new Set(ids.values());
        await dropUnusedSentences(
          tx,
          batch.language,
          pathSentenceIds(existing.body).filter((id) => !now.has(id)),
          mode?.sync ? { by } : undefined,
        );
        round.updated++;
      } else {
        saved = await tx.pathLesson.create({ data: { language: batch.language, code, ...data } });
        round.added++;
      }
      round.accepted.push({ label: code, entity: { type: "path_lesson", id: saved.id }, record: raw, part: "lesson" });
    }
    return round;
  },
};
