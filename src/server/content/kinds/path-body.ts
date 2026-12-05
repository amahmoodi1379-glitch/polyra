/** Reading a stored A1 path lesson (`path_lesson.body`, `kinds/path.ts`), without the importer's imports. */

/** A stored sentence of a lesson: its id, the voice its speaker asks for, and whether it joins the bank. */
export type StoredPathSentence = { sentence_id: number; role: 0 | 1 | null; bank: boolean };

/** Every sentence of a lesson record or body, in a fixed order. */
export function lessonSentences<T>(value: unknown, test: (item: unknown) => item is T): T[] {
  const out: T[] = [];
  const walk = (item: unknown) => {
    if (test(item)) out.push(item);
    else if (Array.isArray(item)) item.forEach(walk);
    else if (item && typeof item === "object") Object.values(item).forEach(walk);
  };
  walk(value);
  return out;
}

export const isStored = (value: unknown): value is StoredPathSentence => !!value && typeof value === "object" && typeof (value as StoredPathSentence).sentence_id === "number";
/** The sentence ids a stored lesson uses. */
export const pathSentenceIds = (body: unknown) => [...new Set(lessonSentences(body, isStored).map((item) => item.sentence_id))];

