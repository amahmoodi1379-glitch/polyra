import { fold, splitPieces } from "./tokens";

/**
 * The A1 path's «100% rule» (PRD §8ج.1): every written form of a lesson was taught in that lesson or before it. A form is
 * a word as it is written (`suis` and `es` are two forms; knowing «être» is knowing neither). The content check and the
 * engine share these functions: the check refuses a lesson that breaks the rule, the engine shows a path learner only
 * sentences whose every form a finished lesson taught (§8ج.5).
 */

/** A form as the path counts it: its folded pieces joined by one space («S'il vous plaît» → "s il vous plaît"). */
export function formKey(text: string): string {
  return splitPieces(text)
    .map((piece) => fold(piece.text))
    .join(" ");
}

/** The pieces of a sentence a learner has to read: folded, without names and numbers (`skip`: their spans). */
export function readPieces(text: string, skip: readonly [number, number][]): string[] {
  return splitPieces(text)
    .filter((piece) => !/^\p{Nd}/u.test(piece.text) && !skip.some(([start, end]) => piece.start >= start && piece.end <= end))
    .map((piece) => fold(piece.text));
}

/** What a learner of the path has been taught: each form with the index of the lesson that taught it first. */
export type TaughtForms = { at: Map<string, number>; longest: number };

export function taughtForms(lessons: readonly { forms: readonly string[] }[]): TaughtForms {
  const at = new Map<string, number>();
  let longest = 1;
  lessons.forEach((lesson, index) => {
    for (const form of lesson.forms) {
      if (!form || at.has(form)) continue;
      at.set(form, index);
      longest = Math.max(longest, form.split(" ").length);
    }
  });
  return { at, longest };
}

/**
 * The first lesson index after which every piece can be read, or Infinity. A run of pieces may be read as one taught form
 * («s il vous plaît»), each piece on its own, or a mix: the reading that needs the earliest lesson wins.
 */
export function readableAt(pieces: readonly string[], taught: TaughtForms): number {
  const n = pieces.length;
  const best: number[] = new Array(n + 1).fill(Infinity);
  best[0] = -1;
  for (let i = 0; i < n; i++) {
    if (best[i] === Infinity) continue;
    for (let length = 1; length <= Math.min(taught.longest, n - i); length++) {
      const lesson = taught.at.get(length === 1 ? pieces[i] : pieces.slice(i, i + length).join(" "));
      if (lesson === undefined) continue;
      const need = Math.max(best[i], lesson);
      if (need < best[i + length]) best[i + length] = need;
    }
  }
  return n === 0 ? -1 : best[n];
}

/** Pieces no taught form covers, for the content check's message. */
export function untaught(pieces: readonly string[], taught: TaughtForms, upTo: number): string[] {
  const covered = new Array(pieces.length).fill(false);
  for (let i = 0; i < pieces.length; i++) {
    for (let length = 1; length <= Math.min(taught.longest, pieces.length - i); length++) {
      const lesson = taught.at.get(length === 1 ? pieces[i] : pieces.slice(i, i + length).join(" "));
      if (lesson !== undefined && lesson <= upTo) for (let k = i; k < i + length; k++) covered[k] = true;
    }
  }
  return [...new Set(pieces.filter((_, index) => !covered[index]))];
}

/**
 * Where a form is written in a text («un» in «Bonjour ! Un café.», «s'il vous plaît»), as the span of its pieces, or null.
 * The first place it is written whole; a form inside a longer word does not count.
 */
export function formSpan(text: string, form: string): [number, number] | null {
  const want = splitPieces(form).map((piece) => fold(piece.text));
  if (want.length === 0) return null;
  const pieces = splitPieces(text);
  for (let i = 0; i + want.length <= pieces.length; i++) {
    if (want.every((value, k) => fold(pieces[i + k].text) === value)) return [pieces[i].start, pieces[i + want.length - 1].end];
  }
  return null;
}

/** The text writes the form whole (`formSpan`). */
export const containsForm = (text: string, form: string) => formSpan(text, form) !== null;
