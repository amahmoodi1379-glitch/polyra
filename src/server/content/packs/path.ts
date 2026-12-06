import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { massArticle } from "@/engine/build";
import { hasCard, isCardRegister, type Gender, type Pos, type WordC } from "@/engine/content";
import { containsForm, formKey, readableAt, readPieces, taughtForms, untaught } from "@/engine/pathforms";
import { fold } from "@/engine/tokens";
import type { Analyzer, MappedToken, Token } from "./analyze";
import { formExceptions } from "./sentences";
import type { PackWord } from "./words";

/**
 * The A1 path (PRD §8ج): units of short lessons in `content/<language>/path/NN-unit/`, each with `unit.txt` and one
 * file per lesson (`MM-name.txt`); folder and file names give the order. `characters.txt` names the people (their
 * voice and how they look), `release.json` says who sees the path. Format in content/README.md («The A1 path»).
 *
 * Every written form of a lesson must be taught in it or before it (the 100% rule, `src/engine/pathforms.ts`). A
 * lesson that breaks it, or any other rule here, is an error: the loader loads no lesson of a pack with errors.
 */

type Note = { file: string; line: number; text: string };

/** A sentence of a lesson as the importer stores it; `role` is the machine voice (0 or 1) its speaker asks for. */
export type PathSentence = { text: string; tts_text: string | null; translation_fa: string; tokens: Token[]; role: 0 | 1 | null; bank: boolean };
export type PathSmall = { s: PathSentence; example: PathSentence; note_fa: string };
export type PathLine = { speaker: string; s: PathSentence; wrong: PathSentence[]; why_fa: string | null };
export type PathRecord = {
  code: string;
  unit: { no: number; title_fa: string; can_do_fa: string };
  no: number;
  title_fa: string;
  can_do_fa: string;
  known: PathSentence[];
  scene: { fa: string; image_prompt: string | null; lines: PathLine[] } | null;
  role: string | null;
  /** `use_fa`: what the chunk means and when it is said, in plain Persian; `tip_fa`: how to hear and say it. */
  chunks: { code: string; say: PathSentence; use_fa: string | null; tip_fa: string | null }[];
  /** Small words, each explained before any question asks about it (owner, 6 Dec 2026): the word, an example, the note. */
  teaches: PathSmall[];
  pattern: { title_fa: string; ask_fa: string | null; see: PathSentence[]; notes_fa: string[]; rows: { cells: string[]; mark?: number; s: PathSentence }[] } | null;
  practice: PathSentence[];
  /** The forms this lesson teaches first (`formKey`), in the order met. */
  forms: string[];
  /** Persian names of the speakers, by label. */
  people: Record<string, string>;
};
export type PathSource = { file: string; order: number; code: string; record: PathRecord; codes: string[] };
/** Who sees the path; `complete`: it holds the whole of A1, so a learner who finished it goes on with the usual engine (PRD §8ج.2). */
export type PathRelease = { testers: boolean; live: boolean; complete?: boolean };
export type BuiltPath = { lessons: PathSource[]; release: PathRelease; errors: Note[]; notes: Note[]; exceptions: { code: string; surface: string }[] };

type Character = { label: string; gender: "f" | "m"; fa: string; look: string; say: string | null };

/** Lesson sizes (PRD §8ج.1); a review lesson may bring a single chunk. */
const SIZES = { scene: [2, 6], chunks: [1, 6], practice: [3, 10], wrong: 2, lessons: [6, 10] } as const;
const SECTIONS = new Set(["known", "scene", "new", "teaches", "pattern", "practice"]);

/** The machine voice of a speaker: French reads women with its first voice, German with its second (`machineVoices`). */
const roleOf = (language: string, gender: "f" | "m"): 0 | 1 => (language === "de" ? (gender === "m" ? 0 : 1) : gender === "f" ? 0 : 1);

const tokensOf = (tokens: MappedToken[]): Token[] => tokens.map(({ surface, kind, code, meaning_fa }) => ({ surface, kind, code, meaning_fa }));

function readCharacters(file: string, text: string, errors: Note[]) {
  const people = new Map<string, Character>();
  let style = "";
  for (const [index, raw] of text.split("\n").entries()) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    if (line.startsWith("style:")) {
      style = line.slice(6).trim();
      continue;
    }
    const [label, gender, fa, look, say] = line.split("|").map((cell) => cell.trim());
    if (!label || (gender !== "f" && gender !== "m") || !fa || !look) {
      errors.push({ file, line: index + 1, text: "a person is «label | f or m | Persian name | how they look» (and «| how the voice says the name»)" });
      continue;
    }
    people.set(label, { label, gender, fa, look, say: say || null });
  }
  return { people, style };
}

/** `content/<language>/path/release.json`, read without building the pack (the loader applies it at every start). */
export function readPathRelease(language: string, contentRoot = process.cwd()): { release: PathRelease; errors: string[] } {
  const errors: Note[] = [];
  const release = readRelease("", join(contentRoot, "content", language, "path", "release.json"), errors);
  return { release, errors: errors.map((error) => `content/${language}/path/release.json: ${error.text}`) };
}

function readRelease(file: string, path: string, errors: Note[]): PathRelease {
  if (!existsSync(path)) return { testers: false, live: false };
  try {
    const value = JSON.parse(readFileSync(path, "utf8")) as Partial<PathRelease>;
    if (typeof value.testers !== "boolean" || typeof value.live !== "boolean") throw new Error("needs «testers» and «live», true or false");
    if (value.complete !== undefined && typeof value.complete !== "boolean") throw new Error("«complete» is true or false");
    return { testers: value.testers, live: value.live, ...(value.complete ? { complete: true } : {}) };
  } catch (error) {
    errors.push({ file, line: 1, text: error instanceof Error ? error.message : String(error) });
    return { testers: false, live: false };
  }
}

/** The forms a chunk teaches, and the ones its card shows that must be taught already (a noun's article). */
export function chunkForms(word: { lemma: string; pos: Pos | string; gender: Gender | string | null; number?: string | null }, language: string): { forms: string[]; needs: string[] } {
  const forms = [formKey(word.lemma)];
  if (word.pos !== "noun" || !word.gender) return { forms, needs: [] };
  if (word.number === "pl_only") return { forms, needs: [language === "fr" ? "les" : "die"] };
  if (word.number === "sg_only" && language === "fr") return { forms, needs: [formKey(massArticle(word.lemma, word.gender))] };
  // The article the card shows (`displayFor` in the engine): French «un»/«une», German der/die/das (the list's gender cell is the article).
  const article = language === "fr" ? (word.gender === "f" ? "une" : "un") : word.gender === "die" || word.gender === "f" ? "die" : word.gender === "das" || word.gender === "n" ? "das" : "der";
  return { forms, needs: [article] };
}

const asWord = (item: PackWord): Pick<WordC, "lemma" | "pos" | "gender" | "number"> & { noCard: boolean; register: string } => ({
  lemma: item.word.lemma,
  pos: item.word.pos as Pos,
  gender: (item.word.gender ?? null) as Gender | null,
  number: (item.word.number ?? null) as WordC["number"],
  noCard: Boolean(item.word.no_card),
  register: item.word.register ?? "standard",
});

export function buildPath(analyzer: Analyzer, contentRoot: string, language: string): BuiltPath {
  const base = join("content", language, "path");
  const out: BuiltPath = { lessons: [], release: { testers: false, live: false }, errors: [], notes: [], exceptions: [] };
  const dir = join(contentRoot, base);
  if (!existsSync(dir)) return out;
  out.release = readRelease(join(base, "release.json"), join(dir, "release.json"), out.errors);
  const charactersFile = join(base, "characters.txt");
  const { people, style } = existsSync(join(dir, "characters.txt"))
    ? readCharacters(charactersFile, readFileSync(join(dir, "characters.txt"), "utf8"), out.errors)
    : { people: new Map<string, Character>(), style: "" };

  const units = readdirSync(dir)
    .filter((name) => /^\d\d-/.test(name) && statSync(join(dir, name)).isDirectory())
    .sort();
  const codes = new Map<string, string>();
  const chunkAt = new Map<string, string>();
  /** What the lessons before this one taught, lesson by lesson (for the 100% rule). */
  const before: { forms: string[] }[] = [];
  let order = 0;

  for (const [unitIndex, unitName] of units.entries()) {
    const unitDir = join(dir, unitName);
    const unitFile = join(base, unitName, "unit.txt");
    const unitHead = new Map<string, string>();
    if (!existsSync(join(unitDir, "unit.txt"))) out.errors.push({ file: unitFile, line: 1, text: "a unit needs unit.txt with «title:» and «can_do:»" });
    else
      for (const raw of readFileSync(join(unitDir, "unit.txt"), "utf8").split("\n")) {
        const colon = raw.indexOf(":");
        if (colon > 0) unitHead.set(raw.slice(0, colon).trim(), raw.slice(colon + 1).trim());
      }
    for (const key of ["title", "can_do"]) if (!unitHead.get(key)) out.errors.push({ file: unitFile, line: 1, text: `missing «${key}:»` });
    const unit = { no: unitIndex + 1, title_fa: unitHead.get("title") ?? "", can_do_fa: unitHead.get("can_do") ?? "" };
    const files = readdirSync(unitDir)
      .filter((name) => /^\d\d-.*\.txt$/.test(name))
      .sort();
    if (files.length < SIZES.lessons[0] || files.length > SIZES.lessons[1])
      out.notes.push({ file: unitFile, line: 1, text: `a unit has ${SIZES.lessons[0]} to ${SIZES.lessons[1]} lessons (this one ${files.length})` });

    for (const [lessonIndex, name] of files.entries()) {
      const file = join(base, unitName, name);
      const lesson = readLesson(file, readFileSync(join(unitDir, name), "utf8"));
      if (!lesson) continue;
      const { record, sentences, used } = lesson;
      record.unit = unit;
      record.no = lessonIndex + 1;
      const code = record.code;
      const expected = new RegExp(`^${language}-u${String(unit.no).padStart(2, "0")}-l${String(lessonIndex + 1).padStart(2, "0")}$`);
      if (!expected.test(code)) say(file, 1, `code «${code}» should be ${language}-u${String(unit.no).padStart(2, "0")}-l${String(lessonIndex + 1).padStart(2, "0")}`);
      if (codes.has(code)) say(file, 1, `code «${code}» is also the code of ${codes.get(code)}`);
      codes.set(code, file);

      // What this lesson teaches: its chunks, its «teaches» and «known» forms, the cells of its table.
      const forms: string[] = [];
      const add = (form: string) => {
        if (form && !forms.includes(form)) forms.push(form);
      };
      const taughtSoFar = taughtForms(before);
      const needs: { form: string; line: number; chunk: string }[] = [];
      for (const chunk of lesson.chunks) {
        const item = analyzer.word(chunk.code);
        if (!item) {
          say(file, chunk.line, `«${chunk.code}» is not a word of the lists`);
          continue;
        }
        const word = asWord(item);
        if (!hasCard({ noCard: word.noCard, register: word.register } as WordC) || !isCardRegister(word.register))
          say(file, chunk.line, `«${chunk.code}» has no review card (no_card or colloquial): write it under «teaches:»`);
        if (levelOf(item) !== "A1") say(file, chunk.line, `«${chunk.code}» is a word of ${levelOf(item)}, not A1`);
        const other = chunkAt.get(chunk.code);
        if (other) say(file, chunk.line, `«${chunk.code}» is already a new chunk of ${other}`);
        chunkAt.set(chunk.code, code);
        const own = chunkForms(word, language);
        own.forms.forEach(add);
        for (const form of own.needs) needs.push({ form, line: chunk.line, chunk: chunk.code });
        if (!chunk.say.tokens.some((token) => token.code === chunk.code)) say(file, chunk.line, `the sentence of «${chunk.code}» must hold it`);
      }
      for (const sentence of [...record.teaches.map((item) => item.s), ...record.known]) add(formKey(sentence.text));
      for (const row of record.pattern?.rows ?? []) for (const cell of row.cells) add(formKey(cell));
      const now = taughtForms([...before, { forms }]);
      const index = before.length;
      for (const need of needs)
        if ((now.at.get(need.form) ?? Infinity) > index) say(file, need.line, `«${need.chunk}» is shown as «${need.form} …», but «${need.form}» is not taught yet: teach it first (in «teaches:» or before)`);

      // The 100% rule on every sentence of the lesson, names and numbers aside.
      for (const { line, sentence, skip } of sentences) {
        const pieces = readPieces(sentence.text, skip);
        if (readableAt(pieces, now) <= index) continue;
        const missing = untaught(pieces, now, index);
        say(file, line, `«${sentence.text}» uses ${missing.map((piece) => `«${piece}»`).join(", ") || "a form"} before it is taught (100% rule, PRD §8ج.1)`);
      }
      // Names the forms that were taught before and are taught here again (not an error: a «teaches» may repeat).
      const fresh = forms.filter((form) => !taughtSoFar.at.has(form));
      before.push({ forms: fresh });
      record.forms = fresh;
      if (out.errors.some((error) => error.file === file)) continue;
      out.lessons.push({ file, order: ++order, code, record, codes: [...new Set([...used, ...lesson.chunks.map((chunk) => chunk.code)])] });
    }
  }
  return out;

  function say(file: string, line: number, text: string) {
    out.errors.push({ file, line, text });
  }

  function levelOf(item: PackWord) {
    return item.level;
  }

  /** One lesson file: its record (forms filled in by the caller) and every sentence with its line, for the checks. */
  function readLesson(file: string, text: string) {
    const head = new Map<string, string>();
    const sentences: { line: number; sentence: PathSentence; skip: [number, number][] }[] = [];
    const used = new Set<string>();
    const chunks: { code: string; say: PathSentence; use_fa: string | null; tip_fa: string | null; line: number }[] = [];
    const record: PathRecord = {
      code: "",
      unit: { no: 0, title_fa: "", can_do_fa: "" },
      no: 0,
      title_fa: "",
      can_do_fa: "",
      known: [],
      scene: null,
      role: null,
      chunks: [],
      teaches: [],
      pattern: null,
      practice: [],
      forms: [],
      people: {},
    };
    let section: string | null = null;
    let roleAt = 0;
    let ok = true;
    const fail = (line: number, message: string) => {
      say(file, line, message);
      ok = false;
    };

    /** «[Label:] text | Persian», analysed in the path's scope. */
    const sentence = (line: number, raw: string, options: { speakerRequired?: boolean; bank?: boolean } = {}): { speaker: string | null; s: PathSentence } | null => {
      const cells = raw.split("|").map((cell) => cell.trim());
      let main = cells[0] ?? "";
      const translation = cells[1] ?? "";
      let speaker: string | null = null;
      const colon = main.indexOf(":");
      if (colon > 0 && people.has(main.slice(0, colon).trim())) {
        speaker = main.slice(0, colon).trim();
        main = main.slice(colon + 1).trim();
      } else if (colon > 0 && options.speakerRequired) {
        fail(line, `«${main.slice(0, colon).trim()}» is not a person of characters.txt`);
        return null;
      }
      if (options.speakerRequired && !speaker) {
        fail(line, "a line of the scene starts with its speaker («Sara: …»)");
        return null;
      }
      if (!translation) {
        fail(line, "missing the Persian translation after «|»");
        return null;
      }
      const analysis = analyzer.analyze(main, { level: "A1", path: true });
      for (const problem of analysis.errors) fail(line, problem);
      for (const note of analysis.notes) out.notes.push({ file, line, text: note });
      if (analysis.errors.length > 0) return null;
      for (const token of analysis.tokens) if (token.code) used.add(token.code);
      // Forms the import would doubt («promenée» for se promener, «vais … bien» for aller bien) are confirmed, as for sentences.
      out.exceptions.push(...formExceptions(analysis.tokens, (code) => analyzer.word(code)?.word.lemma));
      const person = speaker ? people.get(speaker) : undefined;
      if (speaker && person) record.people[speaker] = person.fa;
      // A name the machine voice would misread is said as characters.txt asks (Vanda → «Wanda»).
      let tts: string | null = null;
      for (const other of people.values())
        if (other.say && analysis.text.includes(other.label)) tts = (tts ?? analysis.text).replaceAll(other.label, other.say);
      const s: PathSentence = {
        text: analysis.text,
        tts_text: tts,
        translation_fa: translation,
        tokens: tokensOf(analysis.tokens),
        role: person ? roleOf(language, person.gender) : null,
        bank: Boolean(options.bank),
      };
      const skip = analysis.tokens.filter((token) => token.kind === "name").map((token) => [token.start, token.end] as [number, number]);
      sentences.push({ line, sentence: s, skip });
      return { speaker, s };
    };

    for (const [index, raw] of text.split("\n").entries()) {
      const at = index + 1;
      const line = raw.trim();
      if (!line || line.startsWith("//")) continue;
      const colon = line.indexOf(":");
      const key = colon > 0 ? line.slice(0, colon).trim() : "";
      const value = colon > 0 ? line.slice(colon + 1).trim() : "";
      if (SECTIONS.has(key)) {
        section = key;
        if (key === "scene") {
          if (record.scene) fail(at, "a lesson has one scene");
          record.scene = { fa: value, image_prompt: null, lines: [] };
          if (!value) fail(at, "«scene:» says in Persian where we are and what happens");
        } else if (key === "pattern") {
          if (record.pattern) fail(at, "a lesson has one pattern");
          record.pattern = { title_fa: value, ask_fa: null, see: [], notes_fa: [], rows: [] };
          if (!value) fail(at, "«pattern:» needs a short Persian title");
        } else if (value) fail(at, `«${key}:» stands alone on its line; its items follow on the next lines`);
        continue;
      }
      if (section === null) {
        if (!key) fail(at, "a header line needs «key: value»");
        else head.set(key, value);
        continue;
      }
      switch (section) {
        case "known": {
          const made = sentence(at, line);
          if (made) record.known.push(made.s);
          break;
        }
        case "teaches": {
          // «form | Persian | example | its Persian | note: …»: nothing is asked before it is explained (owner, 6 Dec 2026).
          const cells = line.split("|").map((cell) => cell.trim());
          const note = cells.find((cell, k) => k >= 4 && cell.startsWith("note:"));
          if (cells.length < 5 || !note || !cells[2] || !cells[3]) {
            fail(at, "a small word is «form | Persian | example sentence | its Persian | note: what it is and when we say it»");
            break;
          }
          const made = sentence(at, `${cells[0]} | ${cells[1]}`);
          const example = sentence(at, `${cells[2]} | ${cells[3]}`);
          if (made && example) {
            if (!containsForm(example.s.text, made.s.text)) fail(at, `the example of «${made.s.text}» must hold it`);
            record.teaches.push({ s: made.s, example: example.s, note_fa: note.slice(5).trim() });
          }
          break;
        }
        case "practice": {
          const made = sentence(at, line, { bank: true });
          if (made) record.practice.push(made.s);
          break;
        }
        case "new": {
          const cells = line.split("|").map((cell) => cell.trim());
          const tip = cells.find((cell, k) => k >= 3 && cell.startsWith("tip:"));
          const use = cells.find((cell, k) => k >= 3 && cell.startsWith("use:"));
          if (cells.length < 3 || !cells[0]) {
            fail(at, "a new chunk is «word code | its sentence | Persian | use: … | tip: …»");
            break;
          }
          // Every chunk says in plain Persian what it means and when it is said, before any question (owner, 6 Dec 2026).
          if (!use) fail(at, "a new chunk needs «use: …»: what it means and when we say it, in plain Persian");
          const made = sentence(at, `${cells[1]} | ${cells[2]}`, { bank: true });
          if (made) chunks.push({ code: cells[0], say: made.s, use_fa: use ? use.slice(4).trim() : null, tip_fa: tip ? tip.slice(4).trim() : null, line: at });
          break;
        }
        case "scene": {
          const scene = record.scene!;
          if (key === "image") scene.image_prompt = value;
          else if (key === "why") {
            const last = scene.lines.at(-1);
            if (!last || last.wrong.length === 0) fail(at, "«why:» comes after a line's wrong choices");
            else last.why_fa = value;
          } else if (key === "role") {
            record.role = value;
            roleAt = at;
          } else if (line.startsWith("- ")) {
            const last = scene.lines.at(-1);
            const made = sentence(at, line.slice(2));
            if (!last) fail(at, "a wrong choice before the first line");
            else if (made) last.wrong.push(made.s);
          } else {
            const made = sentence(at, line, { speakerRequired: true });
            if (made) scene.lines.push({ speaker: made.speaker!, s: made.s, wrong: [], why_fa: null });
          }
          break;
        }
        case "pattern": {
          const pattern = record.pattern!;
          if (key === "ask") pattern.ask_fa = value;
          else if (key === "note") pattern.notes_fa.push(value);
          else if (key === "see") {
            const made = sentence(at, value);
            if (made) pattern.see.push(made.s);
          } else if (key === "row") {
            const cells = value.split("|").map((cell) => cell.trim());
            if (cells.length < 3 || cells.some((cell) => !cell)) {
              fail(at, "a row is «form | form … | Persian»");
              break;
            }
            // «*une* | clé»: the starred cell is the one that changes (coloured, and asked about); else the last one.
            const raw = cells.slice(0, -1);
            const starred = raw.findIndex((cell) => /^\*.+\*$/u.test(cell));
            if (raw.filter((cell) => /^\*.+\*$/u.test(cell)).length > 1) {
              fail(at, "a row stars at most one cell (the one that changes)");
              break;
            }
            const forms = raw.map((cell) => cell.replace(/^\*(.+)\*$/u, "$1"));
            const made = sentence(at, `${forms.join(" ")} | ${cells.at(-1)}`);
            // What the learner sees: the forms without the reading marks («j'{je}» shows as «j'»).
            const shown = forms.map((cell) => cell.replace(/\{[^}]*\}/gu, ""));
            if (made) pattern.rows.push({ cells: shown, ...(starred >= 0 ? { mark: starred } : {}), s: made.s });
          } else fail(at, "in a pattern: «ask:», «see:», «note:» or «row:»");
          break;
        }
      }
    }

    record.code = head.get("code") ?? "";
    record.title_fa = head.get("title") ?? "";
    record.can_do_fa = head.get("can_do") ?? "";
    for (const k of ["code", "title", "can_do"]) if (!head.get(k)) fail(1, `missing header «${k}:»`);
    record.chunks = chunks.map(({ code, say: s, use_fa, tip_fa }) => ({ code, say: s, use_fa, tip_fa }));

    const scene = record.scene;
    if (scene) {
      if (scene.lines.length < SIZES.scene[0] || scene.lines.length > SIZES.scene[1]) fail(1, `a scene has ${SIZES.scene[0]} to ${SIZES.scene[1]} lines`);
      if (!scene.image_prompt) fail(1, "a scene needs «image:», the English prompt of its picture");
      else {
        // The picture's prompt: the book's style, the scene, and how each person in it looks.
        const inScene = [...people.values()].filter((person) => scene.lines.some((item) => item.speaker === person.label) || scene.image_prompt!.includes(person.label));
        scene.image_prompt = [style, `Scene: ${scene.image_prompt}`, inScene.length ? `People: ${inScene.map((person) => person.look).join("; ")}.` : ""].filter(Boolean).join("\n\n");
      }
      for (const item of scene.lines) {
        const mine = item.speaker === record.role;
        if (mine && item.wrong.length !== SIZES.wrong) fail(1, `«${item.s.text}»: a line of the learner's role has ${SIZES.wrong} wrong choices («- …»)`);
        if (mine && !item.why_fa) fail(1, `«${item.s.text}»: a line of the learner's role needs «why:»`);
        if (!mine && item.wrong.length > 0) fail(1, `«${item.s.text}»: only lines of the role («role: ${record.role ?? "?"}») have wrong choices`);
        const same = new Set([item.s.text, ...item.wrong.map((wrong) => wrong.text)].map((value) => fold(value)));
        if (same.size !== 1 + item.wrong.length) fail(1, `«${item.s.text}»: two choices are the same`);
      }
      if (record.role && !scene.lines.some((item) => item.speaker === record.role)) fail(roleAt, `«role: ${record.role}» is not a speaker of the scene`);
    } else if (record.role) fail(roleAt, "«role:» needs a scene");
    if (chunks.length < SIZES.chunks[0] || chunks.length > SIZES.chunks[1]) fail(1, `a lesson has ${SIZES.chunks[0]} to ${SIZES.chunks[1]} new chunks («new:»)`);
    if (record.practice.length < SIZES.practice[0] || record.practice.length > SIZES.practice[1]) fail(1, `a lesson has ${SIZES.practice[0]} to ${SIZES.practice[1]} practice sentences`);
    const pattern = record.pattern;
    if (pattern) {
      if (pattern.notes_fa.length === 0 || pattern.notes_fa.length > 5) fail(1, "a pattern has one to five «note:» lines (PRD §8ج.9)");
      if (pattern.see.length > 0 && pattern.see.length < 2) fail(1, "a pattern's discovery («see:») has two to four examples");
      if (pattern.see.length > 4) fail(1, "a pattern's discovery («see:») has two to four examples");
    }
    return ok ? { record, sentences, used, chunks } : null;
  }
}
