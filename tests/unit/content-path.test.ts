/**
 * The A1 paths as written in `content/fr/path` and `content/de/path` (PRD §8ج): they build without an error, each lesson knows
 * its unit and place (the map, the strip on home and the end card show them), and every scene has a ready picture prompt for
 * «تصویرها».
 */
import { describe, expect, it } from "vitest";
import { buildPack } from "@/server/content/packs/build";
import { chunkForms } from "@/server/content/packs/path";

function checkPath(language: "fr" | "de") {
  const pack = buildPack(language, { levels: ["A1"] });
  const pathErrors = pack.errors.filter((error) => error.file.includes("/path/"));
  expect(pathErrors).toEqual([]);
  const lessons = pack.levels.find((level) => level.level === "A1")?.path ?? [];
  expect(lessons.length).toBeGreaterThanOrEqual(8);
  const unitOne = lessons.filter((lesson) => lesson.record.unit.no === 1);
  expect(unitOne.map((lesson) => lesson.record.no)).toEqual(unitOne.map((_, i) => i + 1));
  expect(unitOne.every((lesson) => lesson.record.unit.title_fa.length > 0 && lesson.record.unit.can_do_fa.length > 0)).toBe(true);
  for (const lesson of lessons) {
    expect(lesson.code).toMatch(new RegExp(`^${language}-u${String(lesson.record.unit.no).padStart(2, "0")}-l${String(lesson.record.no).padStart(2, "0")}$`));
    const prompt = lesson.record.scene?.image_prompt ?? "";
    expect(prompt, lesson.code).toMatch(/^Warm editorial picture-book illustration/);
    expect(prompt, lesson.code).toContain("Scene: ");
    expect(prompt, lesson.code).toContain("People: ");
    // Nothing is asked before it is explained (owner, 6 Dec 2026): each chunk says what it means, each small word has an example and a note.
    for (const chunk of lesson.record.chunks) expect(chunk.use_fa, `${lesson.code} ${chunk.code}`).toBeTruthy();
    for (const small of lesson.record.teaches) {
      expect(small.note_fa, lesson.code).toBeTruthy();
      expect(small.example.text.toLowerCase(), lesson.code).toContain(small.s.text.toLowerCase().replace(/[.!?]/g, "").trim());
    }
  }
  return { pack, lessons };
}

describe("the French A1 path (content/fr/path)", () => {
  it("builds clean, numbers its lessons, and gives each scene its picture prompt", { timeout: 120_000 }, () => {
    const { pack } = checkPath("fr");
    // Forms the import would doubt are confirmed by the pack, so the load reports no «doubtful word mappings» for the path.
    const exceptions = pack.levels.find((level) => level.level === "A1")?.exceptions ?? [];
    expect(exceptions.some((item) => item.surface === "promenée")).toBe(true);
  });
});

describe("the German A1 path (content/de/path)", () => {
  it("builds clean, numbers its lessons, and gives each scene its picture prompt", { timeout: 120_000 }, () => {
    const { lessons } = checkPath("de");
    // Wanda speaks with the German women's voice (the second one).
    const wanda = lessons.flatMap((lesson) => lesson.record.scene?.lines ?? []).find((line) => line.speaker === "Wanda");
    expect(wanda?.s.role).toBe(1);
  });

  it("asks for the article a German noun card shows: the list's gender cell is der, die or das", () => {
    expect(chunkForms({ lemma: "Tisch", pos: "noun", gender: "der" }, "de")).toEqual({ forms: ["tisch"], needs: ["der"] });
    expect(chunkForms({ lemma: "Lampe", pos: "noun", gender: "die" }, "de")).toEqual({ forms: ["lampe"], needs: ["die"] });
    expect(chunkForms({ lemma: "Buch", pos: "noun", gender: "das" }, "de")).toEqual({ forms: ["buch"], needs: ["das"] });
    expect(chunkForms({ lemma: "Eltern", pos: "noun", gender: "die", number: "pl_only" }, "de")).toEqual({ forms: ["eltern"], needs: ["die"] });
    expect(chunkForms({ lemma: "clé", pos: "noun", gender: "f" }, "fr").needs).toEqual(["une"]);
  });
});
