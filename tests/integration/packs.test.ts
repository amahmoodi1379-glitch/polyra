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

  it("brings in short translations added to a loaded unit's file, never back one a teacher deleted", async () => {
    await loadPack(pack());
    const unit = await testDb.grammarUnit.findFirstOrThrow({ where: { unit_code: "fr-a1-etre" } });
    const [first] = await testDb.translateItem.findMany({ where: { grammar_unit_id: unit.id } });
    expect((await removeItems("translations", "fr", [first.id], null)).state).toBe("deleted");

    type Translation = { prompt_fa: string; accepted_outputs: string[]; tokens: unknown[] };
    const next = pack();
    const list = (next.levels[0].units.find((item) => item.listItem.unit_code === "fr-a1-etre")!.answer as { translations: Translation[] }).translations;
    list.push({ ...list[0], prompt_fa: "من خیلی بزرگم." });
    const report = await loadPack(next);
    expect(report.levels[0].added).toEqual({ translations: 1 });
    const after = await testDb.translateItem.findMany({ where: { grammar_unit_id: unit.id } });
    expect(after.map((row) => row.prompt_fa)).toEqual(["من خیلی بزرگم."]);
    expect(after[0].status).not.toBe("draft");
    expect((await loadPack(next)).levels[0].added).toEqual({});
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

  it("brings a note added to a loaded word's file onto it once, never over a teacher's edit", async () => {
    await loadPack(pack());
    const note = "پیوند با فارسی: …";
    const next = pack();
    const words = next.levels[0].words;
    const voiture = words.find((item) => item.word.code === "voiture")!;
    const chien = words.find((item) => item.word.code === "chien")!;
    voiture.word = { ...voiture.word, note_fa: note };
    chien.word = { ...chien.word, note_fa: note };
    // A teacher edited chien (any field): its note is left to the teacher.
    const chienRow = await testDb.word.findFirstOrThrow({ where: { code: "chien" } });
    await testDb.adminLog.create({ data: { action: "edit", entity: "word", entity_id: String(chienRow.id), before: { meaning_fa: "سگ" }, after: { meaning_fa: "سگ، توله" } } });

    const report = await loadPack(next);
    expect(report.levels[0].added).toEqual({ "word notes": 1 });
    expect((await testDb.word.findFirstOrThrow({ where: { code: "voiture" } })).note_fa).toBe(note);
    expect((await testDb.word.findFirstOrThrow({ where: { code: "chien" } })).note_fa).toBeNull();
    expect(await testDb.adminLog.count({ where: { entity: "word", entity_id: String((await testDb.word.findFirstOrThrow({ where: { code: "voiture" } })).id) } })).toBe(1);

    // Deleted by a teacher afterwards: the next start does not bring it back.
    await testDb.word.updateMany({ where: { code: "voiture" }, data: { note_fa: null } });
    expect((await loadPack(next)).levels[0].added).toEqual({});
    expect((await testDb.word.findFirstOrThrow({ where: { code: "voiture" } })).note_fa).toBeNull();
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

describe("the pack fingerprint (DECISIONS.md 2 and 3 Dec 2026)", () => {
  it("is the same while the pack's code, files and settings stay; a new build of the screens keeps it", () => {
    const root = mkdtempSync(join(tmpdir(), "polyra-pack-"));
    try {
      const levels = ["A1", "A2"];
      const tenses = { A1: ["present"] };
      mkdirSync(join(root, "content", "fr", "words"), { recursive: true });
      writeFileSync(join(root, "content", "fr", "words", "A1.txt"), "voiture\n");
      mkdirSync(join(root, "src", "server", "content"), { recursive: true });
      writeFileSync(join(root, "src", "server", "content", "words.ts"), "export const rule = 1;\n");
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
      // A new build whose changes are only screens.
      writeFileSync(join(root, ".next", "BUILD_ID"), "build-2\n");
      writeFileSync(join(root, "src", "app", "page.tsx"), "export default 2;\n");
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
