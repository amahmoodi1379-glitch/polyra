import { pathSentenceIds } from "../kinds/path-body";
import type { ContentStatus } from "@/generated/prisma/client";
import { db } from "@/server/db";
import type { Tx } from "../kinds/types";
import { logChange, type LogAction } from "./log";
import { entityOf, type LibrarySlug, type StatusAction } from "./slugs";

type Row = { id: number; status: ContentStatus; suspended: boolean };
type Delegate = {
  findMany(args: { where: { id: { in: number[] }; language: string }; select: { id: true; status: true; suspended: true } }): Promise<Row[]>;
  update(args: { where: { id: number }; data: { status?: ContentStatus; suspended?: boolean } }): Promise<unknown>;
  updateMany(args: { where: { id: { in: number[] } }; data: { status: ContentStatus } }): Promise<unknown>;
};

const delegate = (tx: Tx, slug: LibrarySlug): Delegate => {
  const models = {
    words: tx.word,
    sentences: tx.sentence,
    units: tx.grammarUnit,
    tables: tx.conjugationTable,
    transforms: tx.transformItem,
    translations: tx.translateItem,
    texts: tx.text,
    dialogues: tx.dialogue,
    errorfix: tx.errorfixItem,
    writing: tx.writingTask,
    phonics: tx.phonicsLesson,
  };
  return models[slug] as unknown as Delegate;
};

/** Child rows that are retired with their parent (PRD §13.7), by the table they live in. */
export const childTables = ["sentence_target", "question", "transform_item", "translate_item"] as const;
export type ChildTable = (typeof childTables)[number];
type ChildRow = { id: number; status: ContentStatus };

export type Refusal = { id: number; reason: "published" | "retired" | "skeleton" | "sentenceInUse" };
export type StatusResult = { changed: number; unchanged: number; refused: Refusal[] };

/** Where a sentence is used besides its own targets: texts, dialogues and grammar unit examples. */
export async function sentenceUses(tx: Tx, language: string, ids: number[]) {
  const wanted = new Set(ids);
  const [texts, dialogues, units, path] = await Promise.all([
    tx.text.findMany({ where: { language, sentence_ids: { hasSome: ids } }, select: { id: true, sentence_ids: true } }),
    tx.dialogue.findMany({ where: { language }, select: { id: true, turns: true } }),
    tx.grammarUnit.findMany({ where: { language, example_sentence_ids: { hasSome: ids } }, select: { id: true, example_sentence_ids: true } }),
    tx.pathLesson.findMany({ where: { language, status: { not: "retired" } }, select: { id: true, body: true } }),
  ]);
  const used = new Map<number, { texts: number[]; dialogues: number[]; units: number[]; path: number[] }>();
  const add = (sentenceId: number, kind: "texts" | "dialogues" | "units" | "path", ownerId: number) => {
    if (!wanted.has(sentenceId)) return;
    const entry = used.get(sentenceId) ?? { texts: [], dialogues: [], units: [], path: [] };
    if (!entry[kind].includes(ownerId)) entry[kind].push(ownerId);
    used.set(sentenceId, entry);
  };
  for (const text of texts) for (const id of text.sentence_ids) add(id, "texts", text.id);
  for (const unit of units) for (const id of unit.example_sentence_ids) add(id, "units", unit.id);
  // The A1 path's lessons (PRD §8ج) hold their sentences in their body.
  for (const lesson of path) for (const id of pathSentenceIds(lesson.body)) add(id, "path", lesson.id);
  for (const dialogue of dialogues) {
    for (const turn of (dialogue.turns ?? []) as { sentence_id?: number; choices?: { sentence_id?: number }[] }[]) {
      if (turn.sentence_id) add(turn.sentence_id, "dialogues", dialogue.id);
      for (const choice of turn.choices ?? []) if (choice.sentence_id) add(choice.sentence_id, "dialogues", dialogue.id);
    }
  }
  return used;
}

/**
 * Of these sentences, the drafts nothing uses any more (no target, text, dialogue or unit example)
 * are deleted: the sentences of a deleted text or dialogue, or the ones a re-imported one replaced.
 * `setAside` (a content pack's sync): a target set aside no longer counts as a use, and the approved
 * or published ones nothing uses are retired too (they may have been learned; a file may bring them back).
 */
export async function dropUnusedSentences(tx: Tx, language: string, ids: number[], setAside?: { by: number | null }): Promise<number[]> {
  if (ids.length === 0) return [];
  const uses = await sentenceUses(tx, language, ids);
  const live = setAside ? { status: { not: "retired" as const } } : {};
  const targeted = new Set((await tx.sentenceTarget.findMany({ where: { sentence_id: { in: ids }, ...live }, select: { sentence_id: true } })).map((row) => row.sentence_id));
  const unused = ids.filter((id) => !targeted.has(id) && !uses.has(id));
  const drafts = await tx.sentence.findMany({ where: { id: { in: unused }, status: { in: ["draft", "needs_review"] } }, select: { id: true } });
  const dropped = drafts.map((row) => row.id);
  if (dropped.length > 0) await tx.sentence.deleteMany({ where: { id: { in: dropped } } });
  if (setAside) {
    for (const row of await statusRows(tx, "sentences", language, unused)) {
      if (row.status === "approved" || row.status === "published") await moveItem(tx, "sentences", row, { status: "retired" }, setAside.by, "batch");
    }
  }
  return dropped;
}

/**
 * Child rows that go with an item when it is retired: a word's or a unit's targets, a text's questions.
 * `retired` lists the ones retired with it instead, which come back when the item does.
 */
async function children(tx: Tx, slug: LibrarySlug, id: number, retired = false): Promise<Partial<Record<ChildTable, ChildRow[]>>> {
  const live = retired ? { status: "retired" as const } : { status: { not: "retired" as const } };
  const select = { id: true, status: true } as const;
  switch (slug) {
    case "words":
      return { sentence_target: await tx.sentenceTarget.findMany({ where: { target_type: "word", target_id: id, ...live }, select }) };
    case "sentences":
      return { sentence_target: await tx.sentenceTarget.findMany({ where: { sentence_id: id, ...live }, select }) };
    case "units":
      return {
        sentence_target: await tx.sentenceTarget.findMany({ where: { target_type: "grammar", target_id: id, ...live }, select }),
        transform_item: await tx.transformItem.findMany({ where: { grammar_unit_id: id, ...live }, select }),
        translate_item: await tx.translateItem.findMany({ where: { grammar_unit_id: id, ...live }, select }),
      };
    case "texts":
      return { question: await tx.question.findMany({ where: { text_id: id, ...live }, select }) };
    default:
      return {};
  }
}

/** Sets the status of child rows, one table at a time. */
export async function setChildStatus(tx: Tx, table: ChildTable, rows: ChildRow[]) {
  for (const status of new Set(rows.map((row) => row.status))) {
    const ids = rows.filter((row) => row.status === status).map((row) => row.id);
    const where = { id: { in: ids } };
    if (table === "sentence_target") await tx.sentenceTarget.updateMany({ where, data: { status } });
    if (table === "question") await tx.question.updateMany({ where, data: { status } });
    if (table === "transform_item") await tx.transformItem.updateMany({ where, data: { status } });
    if (table === "translate_item") await tx.translateItem.updateMany({ where, data: { status } });
  }
}

/** A word list skeleton (no meaning) or a unit without its lesson is not ready for review yet. */
export async function skeletons(tx: Tx, slug: LibrarySlug, ids: number[]) {
  if (slug === "words") return new Set((await tx.word.findMany({ where: { id: { in: ids }, meaning_fa: null }, select: { id: true } })).map((row) => row.id));
  if (slug === "units") return new Set((await tx.grammarUnit.findMany({ where: { id: { in: ids }, lesson_fa: null }, select: { id: true } })).map((row) => row.id));
  return new Set<number>();
}

export type StatusRow = Row;
export type StatusChange = { status?: ContentStatus; suspended?: boolean };

/**
 * One item's status change with its log row: retiring takes its targets or questions with it. Shared
 * by the lists and «بازبینی», which logs its decisions as `review`.
 */
export async function moveItem(tx: Tx, slug: LibrarySlug, row: Row, data: StatusChange, adminId: number | null, action: LogAction = "status", extra: Record<string, unknown> = {}) {
  const before: Record<string, unknown> = {};
  const after: Record<string, unknown> = { ...extra };
  for (const key of Object.keys(data) as (keyof StatusChange)[]) {
    before[key] = row[key];
    after[key] = data[key];
  }
  const back = row.status === "retired" && data.status !== undefined && data.status !== "retired";
  if (data.status === "retired" || back) {
    for (const [table, list] of Object.entries(await children(tx, slug, row.id, back)) as [ChildTable, ChildRow[]][]) {
      if (list.length === 0) continue;
      before[table] = list;
      after[table] = list.map((child) => ({ id: child.id, status: back ? "draft" : "retired" }));
      await setChildStatus(tx, table, after[table] as ChildRow[]);
    }
  }
  await delegate(tx, slug).update({ where: { id: row.id }, data });
  await logChange(tx, adminId, { action, entity: entityOf[slug], entityId: row.id, before, after });
}

export const statusRows = (tx: Tx, slug: LibrarySlug, language: string, ids: number[]) =>
  delegate(tx, slug).findMany({ where: { id: { in: ids }, language }, select: { id: true, status: true, suspended: true } });

/** A plain status change of many items, without log rows: the caller writes one for all of them. */
export async function setStatus(tx: Tx, slug: LibrarySlug, ids: number[], status: ContentStatus) {
  if (ids.length > 0) await delegate(tx, slug).updateMany({ where: { id: { in: ids } }, data: { status } });
}

/**
 * Send to review, back to draft, suspend, unsuspend or retire some items of one type (PRD §13.2,
 * §13.7). Approving is only done item by item on «بازبینی», publishing in «انتشار» with its checks;
 * a published item can only be suspended or retired here. A sentence inside a text, a dialogue or a
 * unit's examples is not retired on its own. A retired item comes back as a draft, with the targets or
 * questions retired with it. Each change is one `admin_log` row.
 */
export async function changeStatus(slug: LibrarySlug, language: string, ids: number[], action: StatusAction, adminId: number | null): Promise<StatusResult> {
  return db.$transaction(async (tx) => {
    const rows = await statusRows(tx, slug, language, ids);
    const result: StatusResult = { changed: 0, unchanged: 0, refused: [] };
    const blocked = slug === "sentences" && action === "retire" ? await sentenceUses(tx, language, rows.map((row) => row.id)) : new Map();
    const empty = action === "review" ? await skeletons(tx, slug, rows.map((row) => row.id)) : new Set<number>();

    for (const row of rows) {
      let data: StatusChange | null = null;
      if (action === "suspend" || action === "unsuspend") {
        const suspended = action === "suspend";
        if (row.status === "retired") result.refused.push({ id: row.id, reason: "retired" });
        else if (row.suspended !== suspended) data = { suspended };
      } else if (row.status === "retired") {
        if (action === "unretire") data = { status: "draft" };
        else if (action !== "retire") result.refused.push({ id: row.id, reason: "retired" });
      } else if (action === "unretire") {
        // Only retired items come back; the rest are left as they are.
      } else if (action === "retire") {
        if (blocked.has(row.id)) result.refused.push({ id: row.id, reason: "sentenceInUse" });
        else data = { status: "retired" };
      } else if (row.status === "published") {
        result.refused.push({ id: row.id, reason: "published" });
      } else if (action === "review") {
        if (empty.has(row.id)) result.refused.push({ id: row.id, reason: "skeleton" });
        else if (row.status !== "needs_review") data = { status: "needs_review" };
      } else if (row.status !== "draft") {
        data = { status: "draft" };
      }

      if (!data) {
        if (!result.refused.some((item) => item.id === row.id)) result.unchanged++;
        continue;
      }
      await moveItem(tx, slug, row, data, adminId);
      result.changed++;
    }
    return result;
  });
}
