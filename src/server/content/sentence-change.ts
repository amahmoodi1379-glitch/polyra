import { t } from "@/i18n";
import type { Tx } from "./kinds/types";
import { wordCount } from "./kinds/targets";
import { staleAudio } from "./library/edit/shared";
import { logChange, same } from "./library/log";

/**
 * What changes with a sentence wherever it is changed: the sentence editor, «برگردان» and a content pack's sync
 * (`kinds/sentence-store.ts`). Its log columns and what a new text or spoken form does to its audio and its texts.
 */

type StoredTarget = {
  id: number;
  marked_text: string;
  blanks: number;
  accepted: unknown;
  distractors: unknown;
  hint: string | null;
  accepted_full: unknown;
  status: string;
};

export const targetColumns = (target: StoredTarget) => ({
  id: target.id,
  marked_text: target.marked_text,
  accepted: target.accepted,
  distractors: target.distractors,
  hint: target.hint,
  accepted_full: target.accepted_full ?? null,
  status: target.status,
});
export const wordColumns = (row: Record<string, unknown>) => ({
  position: row.position,
  kind: row.kind,
  word_id: row.word_id,
  surface: row.surface,
  spans: row.spans,
  meaning_fa_ctx: row.meaning_fa_ctx,
  suspect: row.suspect,
  code_given: row.code_given,
  candidate_reason: row.candidate_reason,
});

/**
 * What a changed sentence does to its audio and its texts (PRD §13.7, §13.8): a new text makes both
 * files stale; a new spoken form only the machine one. Texts made of the sentence get their word
 * count again and their files go stale; until a new file comes the phone's voice reads them, so a
 * published text stays live (DECISIONS.md: phone voice). Returns the notes the teacher sees. Also
 * used when «برگردان» puts an old text back.
 */
export async function afterSentenceChange(
  tx: Tx,
  adminId: number | null,
  sentence: { id: number; language: string; audio_id: number | null; human_audio_id: number | null },
  change: { textChanged: boolean; ttsChanged: boolean },
) {
  const notes: string[] = [];
  if (change.textChanged) await staleAudio(tx, [sentence.audio_id, sentence.human_audio_id]);
  else if (change.ttsChanged) await staleAudio(tx, [sentence.audio_id]);
  if (!change.textChanged) return notes;
  const texts = await tx.text.findMany({ where: { language: sentence.language, sentence_ids: { has: sentence.id } } });
  for (const item of texts) {
    const lines = await tx.sentence.findMany({ where: { id: { in: item.sentence_ids } }, select: { text: true } });
    const after = { word_count: lines.reduce((sum, line) => sum + wordCount(line.text), 0) };
    const changed = Object.entries(after).filter(([key, value]) => !same(item[key as keyof typeof item], value));
    if (changed.length > 0) {
      await tx.text.update({ where: { id: item.id }, data: after });
      await logChange(tx, adminId, {
        action: "edit",
        entity: "text",
        entityId: item.id,
        before: Object.fromEntries(changed.map(([key]) => [key, item[key as keyof typeof item]])),
        after: Object.fromEntries(changed),
      });
    }
    if (await staleAudio(tx, [item.audio_id, item.human_audio_id])) notes.push(t("admin.library.form.textOfSentenceStale", { title: item.title }));
  }
  return notes;
}
