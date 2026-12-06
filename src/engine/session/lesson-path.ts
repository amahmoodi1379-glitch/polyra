import { baseEx, displayFor, sentenceViewOf, tileCase, tileWords, type BuildEnv, type PathEnv } from "../build";
import { levelIndex, type Content, type PathLessonC, type SentenceC, type WordC } from "../content";
import type { Choice, Ex } from "../ex";
import { SHAPE } from "../exercises";
import { glossaryOf } from "../gloss";
import { fold } from "../tokens";
import { formSpan, readableAt, readPieces, taughtForms } from "../pathforms";
import type { DialogueTurnView, DialogueView, SpeakView } from "../production";
import { shuffle } from "../random";
import { num, type Settings } from "../settings";
import type { LearnerSnapshot } from "../state";
import type { PathLessonView } from "./types";

/**
 * The A1 path for a learner who starts from zero (PRD §8ج): who follows it, what they can read, and the parts of a lesson
 * the session shows. Its lessons come from `Content.path`; the session build places them (§8ج.4) and `play` finishes them.
 */

export const pathKey = (lessonId: number) => `a:${lessonId}`;
export const isPathKey = (key: string) => key.startsWith("a:");

export type PathInfo = {
  lessons: PathLessonC[];
  done: ReadonlySet<number>;
  /** Lessons not finished yet, in the path's order: the next one is always the first (§8ج.2). */
  left: PathLessonC[];
  /** The lessons finished, in the path's order. */
  finished: PathLessonC[];
};

/**
 * Whether the learner follows the path (PRD §8ج.2): their language shows it, their vocabulary starts at the first level, and a
 * lesson is left, or every lesson is done but the path does not hold the whole of A1 yet (`pathComplete`), so the usual new
 * material still waits. Null for everyone else.
 */
export function pathInfo(content: Content, learner: Pick<LearnerSnapshot, "skills" | "pathDone">): PathInfo | null {
  const lessons = content.path ?? [];
  if (lessons.length === 0) return null;
  const vocab = learner.skills.find((skill) => skill.skill === "vocab");
  if (vocab?.knownBelow && levelIndex(content, vocab.knownBelow) > 0) return null;
  const done = new Set(learner.pathDone ?? []);
  const left = lessons.filter((lesson) => !done.has(lesson.id));
  if (left.length === 0 && content.pathComplete) return null;
  return { lessons, done, left, finished: lessons.filter((lesson) => done.has(lesson.id)) };
}

type Reader = Pick<PathEnv, "readable" | "knows">;
const readers = new WeakMap<Content, Map<string, Reader>>();

/** The words of a sentence a learner does not have to read: names and numbers (PRD §8ج.1). */
const skipOf = (sentence: SentenceC): [number, number][] => sentence.tokens.filter((token) => token.kind === "name" || token.kind === "number").flatMap((token) => token.spans);

/**
 * What a learner who finished `lessons` can read (PRD §8ج.5): a sentence every form of which those lessons taught, names and
 * numbers aside. Kept per content and per set of lessons, each sentence worked out once.
 */
export function pathReader(content: Content, lessons: readonly PathLessonC[]): Reader {
  let perContent = readers.get(content);
  if (!perContent) readers.set(content, (perContent = new Map()));
  const key = lessons.map((lesson) => lesson.id).join(",");
  const found = perContent.get(key);
  if (found) return found;
  const taught = taughtForms(lessons);
  const memo = new Map<number, boolean>();
  const reader: Reader = {
    readable: (sentence) => {
      let ok = memo.get(sentence.id);
      if (ok === undefined) memo.set(sentence.id, (ok = readableAt(readPieces(sentence.text, skipOf(sentence)), taught) !== Number.POSITIVE_INFINITY));
      return ok;
    },
    knows: (text) => readableAt(readPieces(text, []), taught) !== Number.POSITIVE_INFINITY,
  };
  perContent.set(key, reader);
  return reader;
}

/** The env of a path learner who finished `lessons`, the lesson being learned among them (PRD §8ج.5). */
export function pathEnv(env: BuildEnv, lessons: readonly PathLessonC[], unitNo: number, settings: Settings): BuildEnv {
  return {
    ...env,
    path: { ...pathReader(env.content, lessons), display: displayFor(env.content.language, true), letterBank: unitNo <= num(settings, "path.keyboard_unit") },
  };
}

// ───────────────────────────── views ─────────────────────────────

function viewOf(content: Content, id: number) {
  const sentence = content.sentences.get(id);
  return sentence ? sentenceViewOf(sentence, content, { translation: true }) : null;
}

const present = <T,>(list: (T | null)[]): T[] => list.filter((item): item is T => item !== null);

export function pathLessonView(content: Content, lesson: PathLessonC): PathLessonView {
  const all = content.path ?? [lesson];
  const inUnit = all.filter((other) => other.unit.no === lesson.unit.no);
  const view = (id: number) => viewOf(content, id);
  const pattern = lesson.pattern;
  return {
    id: lesson.id,
    code: lesson.code,
    unit: { no: lesson.unit.no, title: lesson.unit.titleFa, canDo: lesson.unit.canDoFa, lessons: inUnit.length },
    no: lesson.no,
    title: lesson.titleFa,
    canDo: lesson.canDoFa,
    unitEnd: inUnit.at(-1)?.id === lesson.id,
    known: present(lesson.known.map(view)),
    scene: lesson.scene
      ? {
          fa: lesson.scene.fa,
          image: lesson.scene.image,
          lines: present(lesson.scene.lines.map((line) => {
            const sentence = view(line.sentenceId);
            return sentence ? { speaker: line.speaker, speakerFa: line.speakerFa, line: sentence } : null;
          })),
        }
      : null,
    role: lesson.role,
    roleFa: lesson.scene?.lines.find((line) => line.speaker === lesson.role)?.speakerFa ?? null,
    chunks: lesson.chunks.map((chunk) => chunk.wordId),
    teaches: present(lesson.teaches.map((item) => {
      const word = view(item.id);
      return word ? { word, example: item.exampleId === null ? null : view(item.exampleId), note: item.noteFa } : null;
    })),
    pattern: pattern
      ? {
          title: pattern.titleFa,
          ask: pattern.askFa,
          see: present(pattern.see.map(view)),
          notes: pattern.notesFa,
          rows: present(pattern.rows.map((row) => {
            const sentence = view(row.sentenceId);
            return sentence ? { cells: row.cells, mark: row.mark, sentence } : null;
          })),
        }
      : null,
    glossary: glossaryOf(content, [lesson.scene?.fa, pattern?.titleFa, pattern?.askFa, ...(pattern?.notesFa ?? []), ...lesson.chunks.flatMap((chunk) => [chunk.useFa, chunk.tipFa]), ...lesson.teaches.map((item) => item.noteFa)]),
  };
}

/**
 * The role play (PRD §8ج.3 step 5): each line of the learner's speaker that has two wrong choices, after the line it answers.
 * The other side's line is heard and written; the learner picks their own line from three.
 */
export function pathRole(env: BuildEnv, lesson: PathLessonC): DialogueView | null {
  const { content } = env;
  const lines = lesson.scene?.lines ?? [];
  if (!lesson.role || lines.length < 2) return null;
  const turns: DialogueTurnView[] = [];
  lines.forEach((line, i) => {
    if (i === 0 || line.speaker !== lesson.role || line.wrong.length < SHAPE.pathOptions - 1) return;
    const before = lines[i - 1];
    const ids = shuffle(env.rng, [line.sentenceId, ...line.wrong.slice(0, SHAPE.pathOptions - 1)]);
    const said = viewOf(content, before.sentenceId);
    const choices = present(ids.map((id) => viewOf(content, id)));
    if (!said || choices.length !== ids.length) return;
    turns.push({ line: said, speaker: before.speakerFa, choices, correct: ids.indexOf(line.sentenceId), whyFa: line.whyFa ?? "" });
  });
  return turns.length > 0 ? { id: lesson.id, title: lesson.titleFa, situation: lesson.scene?.fa ?? "", level: content.levels[0], turns } : null;
}

/** «بگو و مقایسه کن» (M8): the lesson's first practice sentence, to hear, say and compare (PRD §8ج.5). */
export function pathSay(content: Content, lesson: PathLessonC): SpeakView | null {
  const sentence = viewOf(content, lesson.practice[0]);
  return sentence ? { sentence } : null;
}

// ───────────────────────────── a question right after each explanation (M10) ─────────────────────────────

/** A form with its first letter as the gap's («Un café» → «Voilà», «Merci»). */
const caseLike = (form: string, surface: string) => (/^\p{Lu}/u.test(surface) ? form.charAt(0).toUpperCase() + form.slice(1) : form);

/**
 * «کدام در جای خالی می‌آید؟» (M10, owner 6 Dec 2026: explain, then ask at once): a sentence of the lesson with `form` taken out
 * (in `part`, when only part of the form is asked: «suis» of «je suis»), the right one and up to two wrong ones from `pool`.
 */
function gapQuestion(env: BuildEnv, lesson: PathLessonC, sentences: SentenceC[], form: string, part: string, pool: string[]): Ex | null {
  const { content, rng } = env;
  for (const sentence of sentences) {
    const whole = formSpan(sentence.text, form);
    if (!whole) continue;
    const inner = formSpan(sentence.text.slice(whole[0], whole[1]), part);
    if (!inner) continue;
    const start = whole[0] + inner[0];
    const end = whole[0] + inner[1];
    const surface = sentence.text.slice(start, end);
    const wrong = shuffle(rng, pool.filter((other, i, list) => fold(other) !== fold(part) && list.findIndex((item) => fold(item) === fold(other)) === i)).slice(
      0,
      SHAPE.pathOptions - 1,
    );
    if (wrong.length === 0) return null;
    const options = shuffle(rng, [
      { id: "right", text: surface, lang: "target" as const },
      ...wrong.map((text, i): Choice => ({ id: `g${i}`, text: caseLike(text, surface), lang: "target" })),
    ]);
    const marked = `${sentence.text.slice(0, start)}{{${surface}}}${sentence.text.slice(end)}`;
    return baseEx(env, "M10", pathKey(lesson.id), { sentence: sentenceViewOf(sentence, content, { marked, translation: true }) }, { kind: "choice", options, correct: "right" }, {
      sentenceId: sentence.id,
      after: sentence.speak,
    });
  }
  return null;
}

/**
 * The questions that follow an explanation at once (owner, 6 Dec 2026: nothing is asked before it is explained, and each
 * explanation is asked about right away): one gap per small word, on another sentence of the lesson where there is one,
 * then up to two gaps on the pattern's changing part (je suis / tu es).
 */
export function pathChecks(env: BuildEnv, lesson: PathLessonC, before: readonly PathLessonC[]): { small: (Ex | null)[]; pattern: Ex[] } {
  const { content } = env;
  const sentenceOf = (id: number) => content.sentences.get(id) ?? null;
  const lessons = [lesson, ...[...before].reverse()];
  const lines = present([...lesson.practice, ...(lesson.scene?.lines ?? []).map((line) => line.sentenceId)].map(sentenceOf));
  const smallForms = lessons.flatMap((other) => present(other.teaches.map((item) => sentenceOf(item.id)?.text ?? null)));
  const chunkForms = lessons.flatMap((other) => present(other.chunks.map((chunk) => content.words.get(chunk.wordId)?.lemma ?? null)));
  const small = lesson.teaches.map((item) => {
    const form = sentenceOf(item.id)?.text;
    if (!form) return null;
    const example = item.exampleId === null ? null : sentenceOf(item.exampleId);
    const others = lines.filter((sentence) => sentence.id !== example?.id);
    return gapQuestion(env, lesson, [...others, ...(example ? [example] : [])], form, form, [...smallForms, ...chunkForms]);
  });
  const rows = (lesson.pattern?.rows ?? []).filter((row) => row.cells.length >= 2);
  const marked = (row: { cells: string[]; mark: number }) => row.cells[row.mark] ?? row.cells.at(-1)!;
  const lastCells = lessons.flatMap((other) => (other.pattern?.rows ?? []).filter((row) => row.cells.length >= 2).map(marked));
  const pattern: Ex[] = [];
  const used = new Set<number>();
  for (const row of shuffle(env.rng, rows)) {
    if (pattern.length >= 2) break;
    const free = [...lines, ...present((lesson.pattern?.see ?? []).map(sentenceOf))].filter((sentence) => !used.has(sentence.id));
    const ex = gapQuestion(env, lesson, free, row.cells.join(" "), marked(row), lastCells);
    if (!ex) continue;
    used.add(ex.sentenceId!);
    pattern.push(ex);
  }
  return { small, pattern };
}

// ───────────────────────────── lesson exercises (M1–M9) ─────────────────────────────

/** Lesson exercises from easy to hard (PRD §8ج.3 step 4); M8 is a card of its own. */
const RANK = ["M1", "M2", "M7", "M9", "M3", "M5", "M4", "M6"] as const;
type PathCode = (typeof RANK)[number];

const lemmaChoice = (word: WordC): Choice => ({ id: `w${word.id}`, text: word.lemma, lang: "target", wordId: word.id });
const sameLemma = (a: WordC, b: WordC) => a.lemma.toLowerCase() === b.lemma.toLowerCase();

/**
 * Up to `count` exercises of the lesson (PRD §8ج.3 step 4, §8ج.5), each type at most twice, easiest first and no type twice in a
 * row. `before`: the lessons the learner finished before this one, for the words and lines a lesson may bring back.
 */
export function pathPractice(env: BuildEnv, lesson: PathLessonC, before: readonly PathLessonC[], opts: { audio: boolean; count: number }): Ex[] {
  const { content, rng } = env;
  const key = pathKey(lesson.id);
  const wordOf = (id: number) => content.words.get(id);
  const sentenceOf = (id: number) => content.sentences.get(id);
  const newWords = present(lesson.chunks.map((chunk) => wordOf(chunk.wordId) ?? null));
  const oldWords = present(before.flatMap((other) => other.chunks).map((chunk) => wordOf(chunk.wordId) ?? null)).filter(
    (word, i, list) => !newWords.some((item) => sameLemma(item, word)) && list.findIndex((item) => sameLemma(item, word)) === i,
  );
  const words = [...newWords, ...shuffle(rng, oldWords)];
  const practice = present(lesson.practice.map((id) => sentenceOf(id) ?? null));
  const sceneLines = present((lesson.scene?.lines ?? []).map((line) => sentenceOf(line.sentenceId) ?? null));
  const oldPractice = present(before.flatMap((other) => other.practice).map((id) => sentenceOf(id) ?? null));
  const used = new Set<number>();
  /** The sentences of `list` not used by another exercise first. */
  const fresh = (list: SentenceC[]) => [...list.filter((item) => !used.has(item.id)), ...list.filter((item) => used.has(item.id))];
  const take = (sentence: SentenceC) => used.add(sentence.id);
  const view = (sentence: SentenceC, translation: boolean) => sentenceViewOf(sentence, content, { translation });

  const builders: Record<PathCode, (n: number) => Ex | null> = {
    // Hear a chunk, tap it: two options the first time, three after (PRD §8ج.5).
    M1: (n) => {
      if (!opts.audio) return null;
      const word = newWords[n % Math.max(1, newWords.length)];
      if (!word) return null;
      const size = n === 0 ? SHAPE.pathM1First : SHAPE.pathOptions;
      const others = shuffle(rng, words.filter((other) => other.id !== word.id && !sameLemma(other, word))).slice(0, size - 1);
      if (others.length < size - 1) return null;
      const options = shuffle(rng, [word, ...others].map(lemmaChoice));
      return baseEx(env, "M1", key, {}, { kind: "choice", options, correct: `w${word.id}` }, { listen: word.speak, after: word.speak });
    },
    // Chunks and their meanings.
    M2: (n) => {
      const group: WordC[] = [];
      for (const word of n === 0 ? words : shuffle(rng, words)) {
        if (group.length >= SHAPE.pathPairs) break;
        if (group.some((other) => sameLemma(other, word) || other.meanings[0] === word.meanings[0])) continue;
        group.push(word);
      }
      if (group.length < 3) return null;
      const left = shuffle(rng, group).map(lemmaChoice);
      const right = shuffle(rng, group).map((word): Choice => ({ id: `m${word.id}`, text: word.meanings[0], lang: "fa", wordId: word.id }));
      const pairs = Object.fromEntries(group.map((word) => [`w${word.id}`, `m${word.id}`]));
      return baseEx(env, "M2", key, {}, { kind: "pairs", left, right, pairs, target: `w${group[0].id}` });
    },
    // Who goes with which form: the rest of a pattern row with its coloured part (je | suis, livre | un), this lesson's first.
    M7: () => {
      const rows = [lesson, ...[...before].reverse()]
        .flatMap((other) => other.pattern?.rows ?? [])
        .filter((row) => row.cells.length >= 2)
        .map((row) => {
          const mark = row.cells[row.mark] !== undefined ? row.mark : row.cells.length - 1;
          return { row, rest: row.cells.filter((_, i) => i !== mark).join(" "), part: row.cells[mark] };
        });
      const chosen: typeof rows = [];
      for (const item of rows) {
        if (chosen.length >= SHAPE.pathPairs) break;
        if (chosen.some((other) => fold(other.rest) === fold(item.rest) || fold(other.part) === fold(item.part))) continue;
        chosen.push(item);
      }
      if (chosen.length < 2 || !lesson.pattern?.rows.some((row) => chosen.some((item) => item.row === row))) return null;
      const left = shuffle(rng, chosen.map((item, i): Choice => ({ id: `a${i}`, text: item.rest, lang: "target" })));
      const right = shuffle(rng, chosen.map((item, i): Choice => ({ id: `b${i}`, text: item.part, lang: "target" })));
      const pairs = Object.fromEntries(chosen.map((_, i) => [`a${i}`, `b${i}`]));
      return baseEx(env, "M7", key, {}, { kind: "pairs", left, right, pairs, target: "a0" });
    },
    // What does it mean: a line of the lesson, three translations.
    M9: () => {
      const sentence = fresh([...practice, ...sceneLines]).find((item) => item.tokens.some((token) => token.kind === "word"));
      if (!sentence) return null;
      // Not a translation inside the right one or holding it («سلام! من سارا هستم.» beside «من سارا هستم.»).
      const apart = (a: string, b: string) => !a.includes(b.replace(/[.!؟?]+$/u, "")) && !b.includes(a.replace(/[.!؟?]+$/u, ""));
      const wrong = shuffle(rng, [...sceneLines, ...practice, ...oldPractice].filter((other) => apart(other.translationFa, sentence.translationFa))).filter(
        (other, i, list) => list.findIndex((item) => item.translationFa === other.translationFa) === i,
      );
      if (wrong.length < SHAPE.pathOptions - 1) return null;
      take(sentence);
      const options = shuffle(rng, [sentence, ...wrong.slice(0, SHAPE.pathOptions - 1)].map((item): Choice => ({ id: `s${item.id}`, text: item.translationFa, lang: "fa" })));
      return baseEx(env, "M9", key, { sentence: view(sentence, false) }, { kind: "choice", options, correct: `s${sentence.id}` }, { sentenceId: sentence.id, after: sentence.speak });
    },
    // Choose the answer: a line of an earlier scene, the learner's line and its two wrong ones; this lesson's own scene only when it has no role play.
    M3: (n) => {
      const sources = [...[...before].reverse(), ...(lesson.role ? [] : [lesson])];
      const turns = sources.flatMap((other) =>
        (other.scene?.lines ?? []).flatMap((line, i, lines) => (i > 0 && line.wrong.length >= SHAPE.pathOptions - 1 ? [{ said: lines[i - 1], line }] : [])),
      );
      const turn = turns[n];
      const said = turn && sentenceOf(turn.said.sentenceId);
      const right = turn && sentenceOf(turn.line.sentenceId);
      if (!turn || !said || !right) return null;
      const options = shuffle(rng, [right, ...present(turn.line.wrong.slice(0, SHAPE.pathOptions - 1).map((id) => sentenceOf(id) ?? null))]).map(
        (item): Choice => ({ id: `s${item.id}`, text: item.text, lang: "target" }),
      );
      if (options.length < SHAPE.pathOptions) return null;
      return baseEx(env, "M3", key, { sentence: view(said, true), speaker: turn.said.speakerFa }, { kind: "choice", options, correct: `s${right.id}` }, { sentenceId: said.id, after: right.speak });
    },
    // Hear a sentence, tap the one written.
    M5: () => {
      if (!opts.audio) return null;
      const sentence = fresh(practice)[0];
      if (!sentence) return null;
      const others = [...practice, ...sceneLines, ...oldPractice]
        .filter((other) => other.text !== sentence.text)
        .filter((other, i, list) => list.findIndex((item) => item.text === other.text) === i)
        .sort((a, b) => Math.abs(a.text.length - sentence.text.length) - Math.abs(b.text.length - sentence.text.length));
      if (others.length < SHAPE.pathOptions - 1) return null;
      take(sentence);
      const options = shuffle(rng, [sentence, ...others.slice(0, SHAPE.pathOptions - 1)].map((item): Choice => ({ id: `s${item.id}`, text: item.text, lang: "target" })));
      return baseEx(env, "M5", key, {}, { kind: "choice", options, correct: `s${sentence.id}` }, { sentenceId: sentence.id, listen: sentence.speak, after: sentence.speak });
    },
    // Build the sentence from its Persian: its words as tiles and one more.
    M4: () => {
      const sentence = fresh([...practice].sort((a, b) => tileWords(b.text).length - tileWords(a.text).length)).find((item) => tileWords(item.text).length >= 3);
      if (!sentence) return null;
      const cased = tileCase(sentence, content);
      const order = tileWords(sentence.text).map(cased);
      const extra = shuffle(
        rng,
        [...words.map((word) => word.lemma), ...[lesson, ...before].flatMap((other) => present(other.teaches.map((item) => sentenceOf(item.id)?.text ?? null)))]
          .filter((text) => tileWords(text).length === 1)
          .map((text) => cased(tileWords(text)[0]))
          .filter((tile) => !order.some((item) => item.toLowerCase() === tile.toLowerCase())),
      ).slice(0, SHAPE.pathExtraTiles);
      const tiles = [...order, ...extra];
      let shuffled = shuffle(rng, tiles);
      for (let tries = 0; shuffled.join(" ") === order.join(" ") && tries < SHAPE.shuffleTries; tries++) shuffled = shuffle(rng, tiles);
      take(sentence);
      return baseEx(env, "M4", key, { translation: sentence.translationFa }, { kind: "tiles", tiles: shuffled, orders: [order] }, { sentenceId: sentence.id, after: sentence.speak });
    },
    // Spell a one-word chunk from its meaning, with its letters and two more.
    M6: (n) => {
      const word = newWords.filter((item) => !/[\s']/.test(item.lemma) && [...item.lemma].length >= 3)[n];
      if (!word) return null;
      const letters = [...word.lemma];
      const have = new Set(letters.map((char) => char.toLowerCase()));
      const pool = [...(content.language === "de" ? "aeiouäöürstnlhcmgdb" : "aeiouéèrstnlcmpdv")].filter((char) => !have.has(char));
      const tiles = [...letters, ...shuffle(rng, pool).slice(0, SHAPE.pathExtraLetters)];
      let shuffled = shuffle(rng, tiles);
      for (let tries = 0; shuffled.join("") === word.lemma && tries < SHAPE.shuffleTries; tries++) shuffled = shuffle(rng, tiles);
      return baseEx(env, "M6", key, { meaning: word.meanings[0] }, { kind: "tiles", tiles: shuffled, orders: [letters] }, { after: word.speak });
    },
  };

  const made: Partial<Record<PathCode, Ex[]>> = {};
  const out: Ex[] = [];
  for (let round = 0; round < SHAPE.pathTypeMax && out.length < opts.count; round++) {
    for (const code of RANK) {
      if (out.length >= opts.count) break;
      if ((made[code]?.length ?? 0) < round) continue;
      const ex = builders[code](round);
      if (!ex) continue;
      (made[code] ??= []).push(ex);
      out.push(ex);
    }
  }
  // Easiest first, and never one type twice in a row where another can come between.
  out.sort((a, b) => RANK.indexOf(a.code as PathCode) - RANK.indexOf(b.code as PathCode));
  for (let i = 1; i < out.length; i++) {
    if (out[i].code !== out[i - 1].code) continue;
    const j = out.findIndex((ex, k) => k > i && ex.code !== out[i].code);
    if (j > 0) [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
