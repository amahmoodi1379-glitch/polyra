import { buildTexts, type TextSource } from "./texts";
import { buildDialogues, type DialogueSource } from "./dialogues";
import { buildErrorfix, type ErrorfixSource } from "./errorfix";
import { buildWriting, type WritingSource } from "./writing";
import type { Range } from "../production-rules";
import { buildPhonics, type PhonicsSource } from "./phonics";
import { buildPath, type PathRelease, type PathSource } from "./path";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { isCardRegister } from "@/engine/content";
import { fold } from "@/engine/tokens";
import { appSettingDefaults } from "@/server/settings/app-catalog";
import { levelRank, type LanguageCode } from "../languages";
import { Analyzer } from "./analyze";
import { buildGrammar, type GrammarUnitSource } from "./grammar";
import { Morph } from "./morph";
import { buildSentences, type SentenceRecord } from "./sentences";
import { buildTables, type PackTable } from "./tables";
import { grammarTiming, tenseForms, type TimingNote } from "./timing";
import { engineCatalog } from "@/server/settings/engine-catalog";
import { checkWordPack, frequencyRanks, PACK_LEVELS, readWordFiles, type PackWord } from "./words";

/**
 * A language's whole content pack, built from `content/<language>/` without a database (owner, 18 Nov
 * 2026: Claude writes all content; format in content/README.md). The checker script and the loader at
 * server start share it: what the checker passes is what the server loads.
 */

/** The first card words of a language make sentences only from each other (PRD §14.9; as `firstWordIds`). */
const FIRST_WORDS = 30;

export type Note = { file: string; line: number; text: string };
export type Exception = { code: string; surface: string };
export type PackLevel = {
  level: string;
  words: PackWord[];
  units: GrammarUnitSource[];
  tables: PackTable[];
  sentences: SentenceRecord[];
  exceptions: Exception[];
  texts: TextSource[];
  dialogues: DialogueSource[];
  /** Find the mistake and guided writing (PRD §8b.5, §8b.6; B1 and B2). */
  errorfix: ErrorfixSource[];
  writing: WritingSource[];
  /** The language's phonics lessons, with its first level (PRD §8: they belong to the start, not a level). */
  phonics: PhonicsSource[];
  /** The A1 path's lessons (PRD §8ج), with A1. */
  path: PathSource[];
};
export type Pack = {
  language: LanguageCode;
  levels: PackLevel[];
  words: PackWord[];
  /** `names.txt`: the loader settles a name that is also a word of the lists (Pierre, pierre) as a name. */
  names: string[];
  errors: Note[];
  warnings: Note[];
  notes: Note[];
  timing: TimingNote[];
  /** Who sees the A1 path (`content/<language>/path/release.json`). */
  pathRelease: PathRelease;
};

/** A short, stable fingerprint of an item as loaded. */
export const hashOf = (value: unknown) => createHash("sha1").update(JSON.stringify(value)).digest("hex").slice(0, 16);

/** The text files of a folder in name order (`grammar/A1/01-etre.txt`, …); none when it does not exist. */
function folder(root: string, path: string): { file: string; text: string }[] {
  let names: string[];
  try {
    names = readdirSync(join(root, path)).filter((name) => name.endsWith(".txt")).sort();
  } catch {
    return [];
  }
  return names.map((name) => ({ file: join(path, name), text: readFileSync(join(root, path, name), "utf8") }));
}

/** Names that may stand in sentences as names (`content/<language>/names.txt`, one per line). */
function readNames(root: string, language: string): Set<string> {
  try {
    const text = readFileSync(join(root, "content", language, "names.txt"), "utf8");
    return new Set(text.split("\n").map((line) => line.trim()).filter((line) => line && !line.startsWith("#")));
  } catch {
    return new Set();
  }
}

export type BuildOptions = {
  /** Where `data/` and `node_modules/` are (the open lexicons and conjugation data). */
  root?: string;
  /** Where `content/` is; the root unless a test brings its own pack. */
  contentRoot?: string;
  /** `conjugation.tenses.<language>`; the default setting when there is no database. */
  tenses?: Record<string, string[]>;
  /** Only these levels (the language's `levels.<language>`). */
  levels?: string[];
  /**
   * A writer's quick check: only the sentence, text, dialogue, find-the-mistake and writing files whose path holds one
   * of these. Words, grammar units and tables are always built (the timing check and the units need them).
   */
  only?: string[];
};

export function buildPack(language: LanguageCode, options: BuildOptions = {}): Pack {
  const root = options.root ?? process.cwd();
  const contentRoot = options.contentRoot ?? root;
  const tenses = options.tenses ?? (appSettingDefaults[`conjugation.tenses.${language}`] as Record<string, string[]>);
  const levels = PACK_LEVELS.filter((level) => !options.levels || options.levels.includes(level));
  const only = options.only;
  const pick = (files: { file: string; text: string }[]) => (only ? files.filter((item) => only.some((part) => item.file.includes(part))) : files);
  const wordPack = checkWordPack(language, readWordFiles(language, contentRoot).filter((file) => levels.includes(file.level as (typeof levels)[number])), frequencyRanks(language, root));
  const words = wordPack.words;
  const names = readNames(contentRoot, language);
  const pack: Pack = {
    language,
    levels: [],
    words,
    names: [...names],
    errors: wordPack.errors.map(({ file, line, lemma, text }) => ({ file, line, text: `${lemma}: ${text}` })),
    warnings: wordPack.warnings.map(({ file, line, lemma, text }) => ({ file, line, text: `${lemma}: ${text}` })),
    notes: [],
    timing: [],
    pathRelease: { testers: false, live: false },
  };
  if (words.length === 0) return pack;

  const morph = new Morph(language, words, root);
  const analyzer = new Analyzer(language, words, morph, names);
  const firstWords = new Set(
    words
      // The A1 path's chunks are taught by the path, not in the list's order (PRD §8ج).
      .filter((item) => !item.word.no_card && isCardRegister(item.word.register) && !item.path)
      .sort((a, b) => levelRank(a.level) - levelRank(b.level) || a.order - b.order)
      .slice(0, FIRST_WORDS),
  );

  const built = levels.map((level) => {
    const grammar = buildGrammar(analyzer, folder(contentRoot, join("content", language, "grammar", level)), level);
    const sentences = buildSentences(analyzer, pick(folder(contentRoot, join("content", language, "sentences", level))), level, firstWords);
    const texts = buildTexts(analyzer, pick(folder(contentRoot, join("content", language, "texts", level))), level);
    const dialogues = buildDialogues(analyzer, pick(folder(contentRoot, join("content", language, "dialogues", level))), level, language);
    pack.errors.push(...grammar.errors, ...sentences.errors, ...texts.errors, ...dialogues.errors);
    pack.notes.push(...grammar.notes, ...sentences.notes, ...texts.notes, ...dialogues.notes);
    return { level, grammar, sentences, texts, dialogues };
  });

  const phonics = buildPhonics(pick(folder(contentRoot, join("content", language, "phonics"))), language);
  pack.errors.push(...phonics.errors);
  pack.notes.push(...phonics.notes);

  // The A1 path (PRD §8ج) belongs to A1; a writer's quick check (`only`) builds it when it names a path file.
  const path = levels.includes("A1") && (!only || only.some((part) => part.includes("path"))) ? buildPath(analyzer, contentRoot, language) : null;
  if (path) {
    pack.errors.push(...path.errors);
    pack.notes.push(...path.notes);
    pack.pathRelease = path.release;
  }

  // Find the mistake and guided writing: their units are those of their level and below.
  const writingWords = appSettingDefaults["prompt.writing_words"] as Record<string, Range>;
  const unitsSoFar = new Set<string>();
  const production = built.map(({ level, grammar }) => {
    for (const unit of grammar.units) unitsSoFar.add(unit.listItem.unit_code);
    const errorfix = buildErrorfix(analyzer, pick(folder(contentRoot, join("content", language, "errorfix", level))), level, new Set(unitsSoFar));
    const writing = buildWriting(analyzer, pick(folder(contentRoot, join("content", language, "writing", level))), level, writingWords[level] ?? [60, 120]);
    pack.errors.push(...errorfix.errors, ...writing.errors);
    pack.notes.push(...errorfix.notes, ...writing.notes);
    return { errorfix, writing };
  });

  // Dialogue codes are unique across the language.
  const dialogueCodes = new Map<string, string>();
  for (const { dialogues } of built) {
    for (const dialogue of dialogues.dialogues) {
      const other = dialogueCodes.get(dialogue.code);
      if (other) pack.errors.push({ file: dialogue.file, line: 1, text: `code «${dialogue.code}» is also the code of ${other}` });
      dialogueCodes.set(dialogue.code, dialogue.file);
    }
  }

  // Unit codes are unique across the language.
  const seen = new Map<string, string>();
  for (const { grammar } of built) {
    for (const unit of grammar.units) {
      const other = seen.get(unit.listItem.unit_code);
      if (other) pack.errors.push({ file: unit.file, line: 1, text: `code «${unit.listItem.unit_code}» is also the code of ${other}` });
      seen.set(unit.listItem.unit_code, unit.file);
    }
  }

  const unitTables = built.flatMap(({ grammar }) => grammar.units.map((unit) => ({ unit_code: unit.listItem.unit_code, level: unit.level, order: unit.order, file: unit.file, tables: unit.tables })));
  const tables = buildTables(language, words, tenses, unitTables, root);
  pack.errors.push(...tables.errors);
  pack.warnings.push(...tables.warnings);
  pack.notes.push(...tables.notes);

  // «Grammar before its lesson»: word sentences that use a grammar point well before its unit (warnings only).
  const cardOrder = words.filter((item) => !item.word.no_card && isCardRegister(item.word.register)).sort((a, b) => levelRank(a.level) - levelRank(b.level) || a.order - b.order);
  const gate = Number(engineCatalog.find((item) => item.key === "gate.grammar_words")?.default ?? 0);
  // Texts and dialogues count from their deepest card word of their level (a learner meets one about then).
  const position = new Map(cardOrder.map((item, index) => [item.word.code, index]));
  const readLines = built.flatMap(({ level, texts, dialogues }) =>
    [...texts.texts, ...dialogues.dialogues].flatMap((item) => {
      const own = cardOrder.filter((word) => word.level === level);
      const deepest = item.codes.map((code) => cardOrder[position.get(code) ?? -1]).filter((word) => word?.level === level).sort((a, b) => position.get(b.word.code)! - position.get(a.word.code)!)[0] ?? own[0];
      return deepest ? item.lines.map((line) => ({ file: item.file, line: line.line, target: deepest, text: line.text, tokens: line.tokens })) : [];
    }),
  );
  pack.timing = grammarTiming(language, [...built.flatMap(({ sentences }) => sentences.lines), ...readLines], unitTables, cardOrder, gate, { words, forms: tenseForms(language, tables.tables) });

  // One text is one stored sentence (PRD §14.9): a path sentence must read and translate as it does elsewhere.
  if (path) pack.errors.push(...sharedSentenceClashes(path.lessons, built));

  const unique = (list: Exception[]) => [...new Map(list.map((item) => [`${item.code}|${item.surface}`, item])).values()];
  for (const [index, { level, grammar, sentences, texts, dialogues }] of built.entries()) {
    pack.levels.push({
      level,
      words: words.filter((item) => item.level === level),
      units: grammar.units,
      tables: tables.tables.filter((table) => table.level === level),
      sentences: sentences.records,
      exceptions: unique([...grammar.exceptions, ...sentences.exceptions, ...texts.exceptions, ...dialogues.exceptions, ...production[index].errorfix.exceptions, ...(level === "A1" ? (path?.exceptions ?? []) : [])]),
      texts: texts.texts,
      dialogues: dialogues.dialogues,
      errorfix: production[index].errorfix.items,
      writing: production[index].writing.tasks,
      phonics: index === 0 ? phonics.lessons : [],
      path: level === "A1" ? (path?.lessons ?? []) : [],
    });
  }
  return pack;
}

type Written = { text: string; translation_fa: string; tokens: { code: string | null; kind: string }[] };
const isWritten = (value: unknown): value is Written =>
  !!value && typeof value === "object" && typeof (value as Written).text === "string" && typeof (value as Written).translation_fa === "string" && Array.isArray((value as Written).tokens);
function writtenIn(value: unknown, out: Written[] = []): Written[] {
  if (isWritten(value)) out.push(value);
  else if (Array.isArray(value)) for (const item of value) writtenIn(item, out);
  else if (value && typeof value === "object") for (const item of Object.values(value)) writtenIn(item, out);
  return out;
}
const sameText = (text: string) => fold(text).replace(/\s+/g, " ").trim();
const reading = (item: Written) => item.tokens.map((token) => `${token.kind}:${token.code ?? ""}`).join(" ");

/**
 * A path lesson's sentence that is also a sentence of the word files, a unit, a text or a dialogue is one stored sentence:
 * it needs the same translation and the same words there, or loading one would rewrite the other. The path joins its
 * chunks («je suis») where the other files read word by word, so such a sentence is written differently in one of them.
 */
function sharedSentenceClashes(lessons: PathSource[], built: { sentences: { records: unknown[] }; grammar: { units: { answer: unknown; file: string }[] }; texts: { texts: { answer: unknown; file: string }[] }; dialogues: { dialogues: { answer: unknown; file: string }[] } }[]): Note[] {
  const seen = new Map<string, { item: Written; file: string }>();
  for (const level of built) {
    for (const record of level.sentences.records) for (const item of writtenIn(record)) seen.set(sameText(item.text), { item, file: `the sentence files (${level.sentences.records.length ? "content/…/sentences" : ""})` });
    for (const source of [...level.grammar.units, ...level.texts.texts, ...level.dialogues.dialogues]) for (const item of writtenIn(source.answer)) seen.set(sameText(item.text), { item, file: source.file });
  }
  const errors: Note[] = [];
  for (const lesson of lessons) {
    for (const item of writtenIn(lesson.record)) {
      const key = sameText(item.text);
      const other = seen.get(key);
      if (!other) {
        seen.set(key, { item, file: lesson.file });
        continue;
      }
      if (other.item.translation_fa !== item.translation_fa)
        errors.push({ file: lesson.file, line: 1, text: `«${item.text}» is also in ${other.file} with another translation («${other.item.translation_fa}»): write the same one` });
      else if (reading(other.item) !== reading(item))
        errors.push({ file: lesson.file, line: 1, text: `«${item.text}» is also in ${other.file}, read there with other words (${reading(other.item)}): change one of them` });
    }
  }
  return errors;
}

/** Counts for the checker's report. */
export function packSummary(pack: Pack) {
  return pack.levels.map((level) => ({
    level: level.level,
    words: level.words.length,
    units: level.units.length,
    grammarTargets: level.units.reduce((sum, unit) => sum + unit.sentenceCount, 0),
    tables: level.tables.length,
    sentences: level.sentences.length,
    targets: level.sentences.reduce((sum, sentence) => sum + sentence.targets.length, 0),
    texts: level.texts.length,
    dialogues: level.dialogues.length,
    errorfix: level.errorfix.length,
    writing: level.writing.length,
    phonics: level.phonics.length,
    path: level.path.length,
  }));
}
