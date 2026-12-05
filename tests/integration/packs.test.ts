import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sentences } from "@/server/content/kinds/sentences";
import { removeItems } from "@/server/content/library/remove";
import { buildPack } from "@/server/content/packs/build";
import { loadPack, loadPacks, PACK_VERSION, packFingerprint } from "@/server/content/packs/load";
import { applyRelease, readRelease } from "@/server/content/packs/release";
import { resetDb, testDb } from "./db";

/** The content packs (content/<language>/) load through the panel's importers and are published. */
beforeEach(async () => {
  await resetDb();
  await testDb.appSetting.create({ data: { key: "levels.fr", value: ["A1", "A2", "B1", "B2"] } });
  // The fixture is small: a word needs one sentence and a unit five targets to be published.
  for (const [key, value] of [
    ["publish.word_min_targets", 1],
    ["publish.unit_min_targets", 2],
  ] as const) {
    await testDb.engineSetting.upsert({ where: { key }, create: { key, value, default_value: value, description_fa: key }, update: { value } });
  }
});
afterEach(() => vi.restoreAllMocks());
afterAll(() => testDb.$disconnect());

const pack = () => buildPack("fr", { contentRoot: "tests/fixtures/packs" });

describe("content packs", () => {
  it("the fixture pack builds without errors", () => {
    expect(pack().errors).toEqual([]);
  });

  it("loads words, units, lessons, tables and sentences, and publishes what is ready", async () => {
    const report = await loadPack(pack());
    const level = report.levels[0];
    expect(level.rejected).toEqual([]);
    expect(level.skipped).toEqual([]);
    expect(level.added).toMatchObject({ units: 2, words: 40, tables: 12, sentences: 14, dialogues: 1, "phonics lessons": 1 });

    const word = await testDb.word.findFirstOrThrow({ where: { language: "fr", code: "voiture" } });
    expect(word.status).toBe("published");
    const unit = await testDb.grammarUnit.findFirstOrThrow({ where: { unit_code: "fr-a1-etre" } });
    expect(unit.status).toBe("published");
    expect(unit.lesson_fa).toMatch(/بودن/);
    const table = await testDb.conjugationTable.findFirstOrThrow({ where: { tense: "présent", word: { code: "être" } } });
    expect(table).toMatchObject({ unit_code: "fr-a1-etre", review_card: true, status: "published" });
    expect(table.forms).toMatchObject({ je: "suis", nous: "sommes" });
    // One sentence written for two words carries both targets.
    const shared = await testDb.sentence.findFirstOrThrow({ where: { text: "La maison est petite." }, include: { targets: true } });
    expect(shared.targets).toHaveLength(2);
    expect(await testDb.formException.count({ where: { word: { code: "être" }, surface: "sont" } })).toBe(1);
    // «Rose» is a name of names.txt and also the adjective rose: settled as a name, so the sentence is published.
    const rose = await testDb.sentence.findFirstOrThrow({ where: { text: "Rose a une voiture." }, include: { words: true } });
    expect(rose.status).toBe("published");
    expect(rose.words.find((row) => row.surface === "Rose")).toMatchObject({ kind: "name", word_id: null, candidate_reason: null });
    expect(await testDb.adminLog.count({ where: { action: "resolve", entity: "sentence", entity_id: String(rose.id) } })).toBe(1);
    const batches = await testDb.importBatch.findMany({ where: { prompt_version: PACK_VERSION } });
    expect(batches.every((batch) => batch.state === "reviewed")).toBe(true);
    expect(report.published).toBeGreaterThan(0);

    // A dialogue's lines and choices are sentences published with it; a phonics lesson takes its place in the list.
    const dialogue = await testDb.dialogue.findFirstOrThrow({ where: { language: "fr", code: "fr-a1-d001" } });
    expect(dialogue.status).toBe("published");
    const turns = dialogue.turns as { sentence_id: number; choices: { sentence_id: number }[]; correct: number }[];
    expect(turns).toHaveLength(5);
    const ids = turns.flatMap((turn) => [turn.sentence_id, ...turn.choices.map((choice) => choice.sentence_id)]);
    expect(await testDb.sentence.count({ where: { id: { in: ids }, status: "published" } })).toBe(20);
    const lesson = await testDb.phonicsLesson.findFirstOrThrow({ where: { language: "fr" } });
    expect(lesson).toMatchObject({ sound_label: "u و ou", kind: "contrast", order_no: 2, status: "published" });

    // Find the mistake and guided writing (B1 and B2 in the real packs; the fixture keeps them in A1).
    expect(level.added).toMatchObject({ "find the mistake": 2, "writing tasks": 1 });
    const item = await testDb.errorfixItem.findFirstOrThrow({ where: { language: "fr", marked_text: { startsWith: "Le chat" } } });
    expect(item).toMatchObject({ unit_codes: ["fr-a1-etre", "fr-a1-er"], status: "published" });
    expect((item.errors as { wrong: string; right: string }[]).map((mark) => mark.right)).toEqual(["est", "mangeons"]);
    const task = await testDb.writingTask.findFirstOrThrow({ where: { language: "fr" } });
    expect(task).toMatchObject({ min_words: 60, max_words: 120, status: "published" });
    expect(task.model_answer).toMatch(/^Je suis un garçon/);
  });

  it("loads an item once: the next start adds nothing, and an item a teacher deleted stays deleted", async () => {
    await loadPack(pack());
    const words = await testDb.word.count();
    const again = await loadPack(pack());
    expect(again.levels[0].added).toEqual({});
    expect(await testDb.word.count()).toBe(words);

    const chien = await testDb.word.findFirstOrThrow({ where: { code: "chien" } });
    const removed = await removeItems("words", "fr", [chien.id], null);
    expect(removed.state).toBe("deleted");
    const third = await loadPack(pack());
    expect(third.levels[0].added).toEqual({});
    expect(await testDb.word.count({ where: { code: "chien" } })).toBe(0);
  });

  it("brings in a short translation added to a loaded unit's file, with the unit", async () => {
    await loadPack(pack());
    const unit = await testDb.grammarUnit.findFirstOrThrow({ where: { unit_code: "fr-a1-etre" } });
    const next = pack();
    const item = next.levels[0].units.find((unit) => unit.listItem.unit_code === "fr-a1-etre")!;
    const answer = item.answer as { translations: { prompt_fa: string }[] };
    item.answer = { ...answer, translations: [...answer.translations, { ...answer.translations[0], prompt_fa: "من خیلی بزرگم." }] };
    const report = await loadPack(next);
    expect(report.levels[0]).toMatchObject({ added: {}, updated: { "grammar units": 1 }, rejected: [] });
    const after = await testDb.translateItem.findMany({ where: { grammar_unit_id: unit.id }, orderBy: { id: "asc" } });
    expect(after.map((row) => [row.prompt_fa, row.status])).toEqual([
      ["من بزرگم.", "published"],
      ["من خیلی بزرگم.", "published"],
    ]);
    expect((await loadPack(next)).levels[0]).toMatchObject({ added: {}, updated: {} });
  });

  it("new items in the files come in at the next start", async () => {
    const first = pack();
    const level = first.levels[0];
    const late = level.sentences.filter((sentence) => sentence.text === "Je vais à la maison.");
    level.sentences = level.sentences.filter((sentence) => !late.includes(sentence));
    await loadPack(first);
    expect(await testDb.sentence.count({ where: { text: "Je vais à la maison." } })).toBe(0);
    const second = await loadPack(pack());
    expect(second.levels[0].added).toEqual({ sentences: 1 });
    const sentence = await testDb.sentence.findFirstOrThrow({ where: { text: "Je vais à la maison." } });
    expect(sentence.status).toBe("published");
  });
});

type Target = { marked_text: string; distractors: string[]; hint: string | null };
type UnitAnswer = {
  unit: { title_fa: string };
  targets: (Target & { sentence: { text: string } })[];
  translations: { prompt_fa: string; accepted_outputs: string[] }[];
  transforms: unknown[];
};
const unitOf = (level: { units: { listItem: { unit_code: string }; answer: Record<string, unknown> }[] }, code: string) =>
  level.units.find((unit) => unit.listItem.unit_code === code)!;

describe("a fix in the files reaches the app (owner, 3 Dec 2026: the files are the content)", () => {
  it("writes a changed word, sentence, unit, table, dialogue and the rest onto what is there, and keeps their rows", async () => {
    await loadPack(pack());
    const ids = {
      word: (await testDb.word.findFirstOrThrow({ where: { code: "voiture" } })).id,
      sentence: (await testDb.sentence.findFirstOrThrow({ where: { text: "J'ai une voiture." } })).id,
      dialogue: (await testDb.dialogue.findFirstOrThrow({ where: { code: "fr-a1-d001" } })).id,
    };
    // An edit logged by hand before 3 Dec 2026 does not keep the file's fix out.
    await testDb.adminLog.create({
      data: { action: "edit", entity: "word", entity_id: String(ids.word), before: { meaning_fa: "ماشین" }, after: { meaning_fa: "ماشین سواری" } },
    });

    // Records are replaced, never changed in place: the loader remembers each record it hashed.
    const next = pack();
    const level = next.levels[0];
    const voiture = level.words.find((item) => item.word.code === "voiture")!;
    voiture.word = { ...voiture.word, meaning_fa: "خودرو", note_fa: "پیوند با فارسی: …" };
    const at = level.sentences.findIndex((record) => record.text === "J'ai une voiture.");
    const sentence = level.sentences[at];
    level.sentences[at] = { ...sentence, translation_fa: "یک خودرو دارم.", targets: [{ ...sentence.targets[0], distractors: ["maison", "fleur", "livre"] }] };
    const etre = unitOf(level, "fr-a1-etre");
    const answer = etre.answer as UnitAnswer;
    etre.answer = {
      ...answer,
      targets: answer.targets.map((target, k) => (k === 0 ? { ...target, hint: "être، با je" } : target)),
      translations: answer.translations.map((item, k) => (k === 0 ? { ...item, accepted_outputs: [...item.accepted_outputs, "Moi, je suis grand."] } : item)),
    };
    level.tables = level.tables.map((table, k) => (k === 0 ? { ...table, review_card: !table.review_card } : table));
    const dialogue = level.dialogues[0];
    const said = dialogue.answer as { dialogue: Record<string, unknown> };
    dialogue.answer = { ...said, dialogue: { ...said.dialogue, title_fa: "خانه، حیوان‌ها و همسایه" } };
    level.errorfix[0].record = { ...level.errorfix[0].record, translation_fa: "گربه کوچک است و ما سیبی می‌خوریم." };
    level.writing[0].record = { ...level.writing[0].record, checklist_fa: ["دست‌کم سه صفت", "یک جمله با nous", "یک سؤال"] };
    level.phonics[0].record = { ...level.phonics[0].record, tip_fa: "u فرانسوی در فارسی نیست." };

    const report = await loadPack(next);
    expect(report.levels[0]).toMatchObject({ added: {}, rejected: [], skipped: [] });
    expect(report.levels[0].updated).toEqual({
      words: 1,
      "grammar units": 1,
      tables: 1,
      sentences: 1,
      dialogues: 1,
      "find the mistake": 1,
      "writing tasks": 1,
      "phonics lessons": 1,
    });
    expect(report.retired).toEqual([]);

    const word = await testDb.word.findUniqueOrThrow({ where: { id: ids.word } });
    expect(word).toMatchObject({ meaning_fa: "خودرو", note_fa: "پیوند با فارسی: …", status: "published" });
    expect(await testDb.adminLog.count({ where: { action: "batch", entity: "word", entity_id: String(ids.word) } })).toBe(1);
    const stored = await testDb.sentence.findUniqueOrThrow({ where: { id: ids.sentence }, include: { targets: true } });
    expect(stored).toMatchObject({ translation_fa: "یک خودرو دارم.", status: "published" });
    expect(stored.targets.map((target) => [target.distractors, target.status])).toEqual([[["maison", "fleur", "livre"], "published"]]);
    const unit = await testDb.grammarUnit.findFirstOrThrow({ where: { unit_code: "fr-a1-etre" } });
    const target = await testDb.sentenceTarget.findFirstOrThrow({
      where: { target_type: "grammar", target_id: unit.id, marked_text: answer.targets[0].marked_text },
    });
    expect(target).toMatchObject({ hint: "être، با je", status: "published" });
    const translation = await testDb.translateItem.findFirstOrThrow({ where: { grammar_unit_id: unit.id, prompt_fa: answer.translations[0].prompt_fa } });
    expect(translation.accepted_outputs).toContain("Moi, je suis grand.");
    expect(await testDb.sentenceTarget.count({ where: { target_type: "grammar", target_id: unit.id, status: "retired" } })).toBe(0);
    const table = await testDb.conjugationTable.findFirstOrThrow({ where: { tense: level.tables[0].tense, word: { code: level.tables[0].verb.word.code } } });
    expect(table.review_card).toBe(level.tables[0].review_card);
    expect(await testDb.dialogue.findUniqueOrThrow({ where: { id: ids.dialogue } })).toMatchObject({
      title_fa: "خانه، حیوان‌ها و همسایه",
      status: "published",
    });
    expect((await testDb.errorfixItem.findFirstOrThrow({ where: { language: "fr", marked_text: { startsWith: "Le chat" } } })).translation_fa).toBe(
      "گربه کوچک است و ما سیبی می‌خوریم.",
    );
    expect((await testDb.writingTask.findFirstOrThrow({ where: { language: "fr" } })).checklist_fa).toEqual(["دست‌کم سه صفت", "یک جمله با nous", "یک سؤال"]);
    expect((await testDb.phonicsLesson.findFirstOrThrow({ where: { language: "fr" } })).tip_fa).toBe("u فرانسوی در فارسی نیست.");

    // The next start finds nothing new and nothing changed.
    const again = pack();
    Object.assign(again.levels[0], {
      words: level.words,
      sentences: level.sentences,
      units: level.units,
      tables: level.tables,
      dialogues: level.dialogues,
      errorfix: level.errorfix,
      writing: level.writing,
      phonics: level.phonics,
    });
    expect((await loadPack(again)).levels[0]).toMatchObject({ added: {}, updated: {} });
  });

  it("retires what the files no longer have, and brings it back when they have it again", async () => {
    await loadPack(pack());
    const next = pack();
    const level = next.levels[0];
    level.sentences = level.sentences.filter((record) => record.text !== "Il aime le chat.");
    level.dialogues = [];
    level.writing = [];
    const etre = unitOf(level, "fr-a1-etre");
    const answer = etre.answer as UnitAnswer;
    etre.answer = { ...answer, targets: answer.targets.slice(1), translations: answer.translations.slice(1) };

    const report = await loadPack(next);
    expect(report.levels[0]).toMatchObject({ added: {}, updated: { "grammar units": 1 }, rejected: [] });
    expect(report.retired.sort()).toEqual(["dialogue «fr-a1-d001»", "sentence «Il aime le chat.»", "writing «خانه و حیوان‌هایت را برای یک دوست توصیف کن.»"]);
    const gone = await testDb.sentence.findFirstOrThrow({ where: { text: "Il aime le chat." }, include: { targets: true } });
    expect([gone.status, ...gone.targets.map((target) => target.status)]).toEqual(["retired", "retired"]);
    expect((await testDb.dialogue.findFirstOrThrow({ where: { code: "fr-a1-d001" } })).status).toBe("retired");
    expect((await testDb.writingTask.findFirstOrThrow({ where: { language: "fr" } })).status).toBe("retired");
    const unit = await testDb.grammarUnit.findFirstOrThrow({ where: { unit_code: "fr-a1-etre" } });
    const first = await testDb.sentenceTarget.findFirstOrThrow({
      where: { target_type: "grammar", target_id: unit.id, marked_text: answer.targets[0].marked_text },
    });
    expect(first.status).toBe("retired");
    expect((await testDb.translateItem.findFirstOrThrow({ where: { grammar_unit_id: unit.id, prompt_fa: answer.translations[0].prompt_fa } })).status).toBe(
      "retired",
    );
    // The target's sentence nothing else uses goes with it; the ledger forgets what was retired.
    expect((await testDb.sentence.findUniqueOrThrow({ where: { id: first.sentence_id } })).status).toBe("retired");
    expect(await testDb.contentPackItem.count({ where: { kind: "dialogue" } })).toBe(0);

    // The files have them again: they come back, published, with their rows (and so their learners' progress).
    const back = await loadPack(pack());
    expect(back.levels[0]).toMatchObject({ added: { sentences: 1, dialogues: 1, "writing tasks": 1 }, updated: { "grammar units": 1 }, rejected: [] });
    expect(back.retired).toEqual([]);
    const again = await testDb.sentence.findUniqueOrThrow({ where: { id: gone.id }, include: { targets: true } });
    expect([again.status, ...again.targets.map((target) => target.status)]).toEqual(["published", "published"]);
    expect((await testDb.dialogue.findFirstOrThrow({ where: { code: "fr-a1-d001" } })).status).toBe("published");
    expect((await testDb.writingTask.findFirstOrThrow({ where: { language: "fr" } })).status).toBe("published");
    expect((await testDb.sentenceTarget.findUniqueOrThrow({ where: { id: first.id } })).status).toBe("published");
    expect((await testDb.sentence.findUniqueOrThrow({ where: { id: first.sentence_id } })).status).toBe("published");
    expect((await testDb.translateItem.findFirstOrThrow({ where: { grammar_unit_id: unit.id, prompt_fa: answer.translations[0].prompt_fa } })).status).toBe(
      "published",
    );
  });

  it("loads a sentence written in two levels once, with the targets of both", async () => {
    // Loaded before with its A1 record only, as the real packs were.
    await loadPack(pack());
    const withCopy = () => {
      const next = pack();
      const record = next.levels[0].sentences.find((item) => item.text === "Le chat est dans la maison.")!;
      const target = {
        ...record.targets[0],
        target: "maison",
        marked_text: "Le chat est dans la {{maison}}.",
        accepted: ["maison"],
        distractors: ["voiture", "fleur", "livre"],
      };
      next.levels[1].sentences = [{ ...record, targets: [target] }];
      return next;
    };
    const report = await loadPack(withCopy());
    expect(report.levels.map((level) => [level.level, level.added, level.updated, level.rejected])).toEqual([
      ["A1", {}, {}, []],
      ["A2", {}, { sentences: 1 }, []],
    ]);
    const sentence = await testDb.sentence.findFirstOrThrow({ where: { text: "Le chat est dans la maison." }, include: { targets: { include: {} } } });
    const words = await testDb.word.findMany({ where: { id: { in: sentence.targets.map((target) => target.target_id) } }, select: { id: true, code: true } });
    expect(sentence.targets.map((target) => [words.find((word) => word.id === target.target_id)?.code, target.status]).sort()).toEqual([
      ["chat", "published"],
      ["maison", "published"],
    ]);
    expect((await loadPack(withCopy())).levels.map((level) => [level.added, level.updated])).toEqual([
      [{}, {}],
      [{}, {}],
    ]);
  });

  it("retires nothing while the pack has errors, or when much of the language is missing at once", async () => {
    await loadPack(pack());
    const withError = pack();
    withError.levels[0].dialogues = [];
    withError.errors.push({ file: "dialogues/A1/01-maison.txt", line: 3, text: "a broken line" });
    expect((await loadPack(withError)).retired).toEqual([]);
    expect((await testDb.dialogue.findFirstOrThrow({ where: { code: "fr-a1-d001" } })).status).toBe("published");

    // A broken word file: 35 of the 40 words and the sentences gone at once.
    const broken = pack();
    broken.levels[0].words = broken.levels[0].words.slice(0, 5);
    broken.levels[0].sentences = [];
    const report = await loadPack(broken);
    expect(report.retired).toEqual([]);
    expect(report.missing).toMatch(/none was retired/);
    expect(await testDb.sentence.count({ where: { status: "retired" } })).toBe(0);
    expect(await testDb.word.count({ where: { status: "retired" } })).toBe(0);
    expect(await testDb.contentPackItem.count({ where: { kind: "sentence" } })).toBe(14);
  });
});

describe("a load that stops (DECISIONS.md 3 Dec 2026)", () => {
  it("keeps the parts it finished, the next language still loads, the error is on «خطاها», and the next start goes on", async () => {
    vi.spyOn(sentences, "importRecords").mockRejectedValueOnce(new Error("the disk is full"));
    const reports = await loadPacks({ languages: ["fr", "de"], contentRoot: "tests/fixtures/packs" });
    expect(reports.map((report) => [report.language, report.failed ?? null])).toEqual([
      ["fr", expect.stringMatching(/the disk is full/)],
      ["de", null],
    ]);
    expect(await testDb.errorLog.count({ where: { where: "job content-load fr" } })).toBe(1);
    // Words, units and their lessons were kept; the words wait for their sentences to be published.
    expect(await testDb.word.count({ where: { language: "fr" } })).toBe(40);
    expect((await testDb.word.findFirstOrThrow({ where: { code: "voiture" } })).status).toBe("approved");
    expect((await testDb.grammarUnit.findFirstOrThrow({ where: { unit_code: "fr-a1-etre" } })).status).toBe("published");
    expect(await testDb.sentence.count({ where: { text: "La maison est petite." } })).toBe(0);

    const next = await loadPack(pack());
    expect(next.levels[0].added).toMatchObject({ sentences: 14, dialogues: 1 });
    expect(next.levels[0].added).not.toHaveProperty("words");
    expect(next.levels[0].rejected).toEqual([]);
    expect((await testDb.word.findFirstOrThrow({ where: { code: "voiture" } })).status).toBe("published");
  });

  it("approves a unit only with its lesson, which a later part writes onto it", async () => {
    const report = await loadPack(pack());
    expect(report.levels[0].rejected).toEqual([]);
    const units = await testDb.grammarUnit.findMany({ where: { language: "fr" }, select: { status: true, lesson_fa: true } });
    expect(units.every((unit) => unit.lesson_fa && unit.status === "published")).toBe(true);
  });
});

describe("the pack fingerprint (DECISIONS.md 2, 3 and 5 Dec 2026)", () => {
  it("is the same while the loader's code, the pack's files and settings stay; a new build of other code keeps it", () => {
    const root = mkdtempSync(join(tmpdir(), "polyra-pack-"));
    try {
      const levels = ["A1", "A2"];
      const tenses = { A1: ["present"] };
      mkdirSync(join(root, "content", "fr", "words"), { recursive: true });
      writeFileSync(join(root, "content", "fr", "words", "A1.txt"), "voiture\n");
      mkdirSync(join(root, "scripts", "content"), { recursive: true });
      writeFileSync(join(root, "scripts", "content", "load.ts"), 'import { rule } from "@/server/content/words";\n');
      mkdirSync(join(root, "src", "server", "content"), { recursive: true });
      writeFileSync(join(root, "src", "server", "content", "words.ts"), "export const rule = 1;\n");
      mkdirSync(join(root, "src", "server", "learn"), { recursive: true });
      writeFileSync(join(root, "src", "server", "learn", "session.ts"), "export const session = 1;\n");
      mkdirSync(join(root, "src", "app"), { recursive: true });
      writeFileSync(join(root, "src", "app", "page.tsx"), "export default 1;\n");
      // Outside a built app (a developer's machine) there is none, so the pack is always built.
      expect(packFingerprint("fr", levels, tenses, root)).toBeNull();

      mkdirSync(join(root, ".next"));
      writeFileSync(join(root, ".next", "BUILD_ID"), "build-1\n");
      const first = packFingerprint("fr", levels, tenses, root);
      expect(first).toMatch(/^[0-9a-f]{16}$/);
      expect(packFingerprint("fr", levels, tenses, root)).toBe(first);

      expect(packFingerprint("fr", ["A1"], tenses, root)).not.toBe(first);
      expect(packFingerprint("fr", levels, { A1: ["present", "passe"] }, root)).not.toBe(first);
      // A new build whose changes are screens and server code the loader does not run.
      writeFileSync(join(root, ".next", "BUILD_ID"), "build-2\n");
      writeFileSync(join(root, "src", "app", "page.tsx"), "export default 2;\n");
      writeFileSync(join(root, "src", "server", "learn", "session.ts"), "export const session = 2;\n");
      expect(packFingerprint("fr", levels, tenses, root)).toBe(first);
      // The code that builds packs changed.
      writeFileSync(join(root, "src", "server", "content", "words.ts"), "export const rule = 2;\n");
      const rebuilt = packFingerprint("fr", levels, tenses, root);
      expect(rebuilt).not.toBe(first);
      writeFileSync(join(root, "content", "fr", "words", "A2.txt"), "maison\n");
      expect(packFingerprint("fr", levels, tenses, root)).not.toBe(rebuilt);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("which levels are open comes from content/<language>/release.json (owner, 3 Dec 2026)", () => {
  const levels = ["A1", "A2", "B1", "B2"];
  const roots: string[] = [];
  const releaseRoot = (value?: unknown) => {
    const root = mkdtempSync(join(tmpdir(), "polyra-release-"));
    roots.push(root);
    mkdirSync(join(root, "content", "fr"), { recursive: true });
    if (value !== undefined) writeFileSync(join(root, "content", "fr", "release.json"), typeof value === "string" ? value : JSON.stringify(value));
    return root;
  };
  afterAll(() => roots.forEach((root) => rmSync(root, { recursive: true, force: true })));

  it("reads the file, and refuses a gap, an unknown level, a live language with nothing open and a broken file", () => {
    expect(readRelease("fr", levels, releaseRoot({ open: ["A1", "A2"], live: true }))).toEqual({ release: { open: ["A1", "A2"], live: true }, errors: [] });
    expect(readRelease("fr", levels, releaseRoot())).toEqual({ release: null, errors: [] });
    expect(readRelease("fr", levels, releaseRoot({ open: ["A1", "B1"], live: true })).errors[0]).toMatch(/without a gap/);
    expect(readRelease("fr", levels, releaseRoot({ open: ["A1", "C1"], live: true })).errors[0]).toMatch(/C1 not among the levels/);
    expect(readRelease("fr", levels, releaseRoot({ open: [], live: true })).errors[0]).toMatch(/needs its first level open/);
    expect(readRelease("fr", levels, releaseRoot("{")).errors[0]).toMatch(/is not JSON/);
    expect(readRelease("fr", levels, releaseRoot({ open: "A1", live: 1 })).errors).toHaveLength(2);
  });

  it("the repository's own files are valid", () => {
    for (const language of ["fr", "de"]) {
      const { release, errors } = readRelease(language, levels);
      expect(errors).toEqual([]);
      expect(release?.open[0]).toBe("A1");
    }
  });

  it("opens what the file lists when nothing blocks it, shows the language, and closes what the file leaves out", async () => {
    await loadPack(pack());
    expect(await applyRelease("fr", { open: ["A1"], live: true }, levels)).toEqual({ opened: ["A1"], closed: [], live: { from: false, to: true }, problems: [] });
    expect(await testDb.levelRelease.findMany({ select: { level: true, released_by: true } })).toEqual([{ level: "A1", released_by: null }]);
    expect((await testDb.language.findUniqueOrThrow({ where: { code: "fr" } })).live).toBe(true);
    // Applied again, nothing changes.
    expect(await applyRelease("fr", { open: ["A1"], live: true }, levels)).toEqual({ opened: [], closed: [], live: null, problems: [] });

    // The fixture has nothing in A2: its checklist blocks it, and the reason goes to «خطاها».
    const blocked = await applyRelease("fr", { open: ["A1", "A2"], live: true }, levels);
    expect(blocked.opened).toEqual([]);
    expect(blocked.problems).toHaveLength(1);
    expect(blocked.problems[0]).toMatch(/^A2 did not open/);

    expect(await applyRelease("fr", { open: [], live: false }, levels)).toEqual({ opened: [], closed: ["A1"], live: { from: true, to: false }, problems: [] });
    expect(await testDb.levelRelease.count()).toBe(0);
    expect(await testDb.adminLog.count({ where: { entity: { in: ["level_release", "language"] } } })).toBe(4);
  });
});
