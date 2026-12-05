import type { ImportBatch, Prisma, PromptKind } from "@/generated/prisma/client";
import type { LanguageCode } from "../languages";
import type { RoundResult } from "../report";

export type Tx = Prisma.TransactionClient;

/** What step 1 shows and stores: the next batch the panel picked (PRD §13.9). */
export type BatchPlan = {
  /** Saved in import_batch.params; enough to import the answer and to resume later. */
  params: Record<string, unknown>;
  /** Values for the template's ⟦name⟧ places. */
  values: Record<string, string>;
  /** Short Persian lines for the admin: what this batch is about. */
  summary: string[];
  /** Level shown in the QA prompt. */
  level: string;
};

export type PlanOptions = {
  level?: string;
  /** P-S only: make sentences for exactly these words (from «سلامت محتوا», PRD §13.11). */
  wordIds?: number[];
  /** How many records the teacher asked for instead of the usual batch size (src/lib/batch-sizes.ts). */
  size?: number;
  /** P-C only: the teacher's own words instead of the frequency list (with `level`, the level of all). */
  words?: string[];
};

/**
 * How an import treats what is already there. `sync`: the content packs (owner, 3 Dec 2026: content lives in the code and
 * the panel changes none). The answer is what the item is now: it is written onto the item whatever its status, nothing
 * changed by hand holds it, and what the item no longer has (a target, a transform, a sentence of a text) is set aside.
 */
export type ImportMode = { sync?: boolean };

/** One part of an answer that is a single object with several lists, like a grammar unit (P-G). */
export type AnswerPart = { key: string; single?: boolean };

/** One content kind on the four-step path: picks the next batch and imports its answers. */
export type ContentKind = {
  kind: PromptKind;
  /** File name in prompts/<version>, e.g. "P-W.md". */
  template: string;
  /** Top-level key of the answer that holds the records, e.g. "words". */
  rootKey: string;
  /**
   * For an answer made of several parts: every part, in order. Records are taken from each part, and
   * `importRecords` gets the part of each record. Without it the answer is one list under rootKey.
   */
  parts?: AnswerPart[];
  /**
   * False when the pasted answer was made for another batch (another grammar unit, other words, the
   * next part of the frequency list), so it is refused as a whole instead of being stored here.
   */
  matches?(batch: ImportBatch, answer: Record<string, unknown>, records: unknown[]): boolean | Promise<boolean>;
  /** Picks the next batch, or null when there is nothing left to make. */
  plan(language: LanguageCode, options: PlanOptions): Promise<BatchPlan | { nothing: string }>;
  /** Called inside the batch's transaction right after it is created (e.g. to reserve list rows). */
  reserve?(tx: Tx, batch: ImportBatch): Promise<void>;
  /**
   * Imports the records of one pasted answer; `parts[i]` is the part record i came from, `by` the
   * admin who pasted it (for the change log).
   */
  importRecords(tx: Tx, batch: ImportBatch, records: unknown[], parts: string[], by: number | null, mode?: ImportMode): Promise<RoundResult>;
};
