/**
 * The French A1 path as written in `content/fr/path` (PRD §8ج): it builds without an error, each lesson knows its unit and
 * place (the map, the strip on home and the end card show them), and every scene has a ready picture prompt for «تصویرها».
 */
import { describe, expect, it } from "vitest";
import { buildPack } from "@/server/content/packs/build";

describe("the French A1 path (content/fr/path)", () => {
  it("builds clean, numbers its lessons, and gives each scene its picture prompt", { timeout: 120_000 }, () => {
    const pack = buildPack("fr", { levels: ["A1"] });
    const pathErrors = pack.errors.filter((error) => error.file.includes("/path/"));
    expect(pathErrors).toEqual([]);
    const lessons = pack.levels.find((level) => level.level === "A1")?.path ?? [];
    // Forms the import would doubt are confirmed by the pack, so the load reports no «doubtful word mappings» for the path.
    const exceptions = pack.levels.find((level) => level.level === "A1")?.exceptions ?? [];
    expect(exceptions.some((item) => item.surface === "promenée")).toBe(true);
    expect(lessons.length).toBeGreaterThanOrEqual(8);
    const unitOne = lessons.filter((lesson) => lesson.record.unit.no === 1);
    expect(unitOne.map((lesson) => lesson.record.no)).toEqual(unitOne.map((_, i) => i + 1));
    expect(unitOne.every((lesson) => lesson.record.unit.title_fa.length > 0 && lesson.record.unit.can_do_fa.length > 0)).toBe(true);
    for (const lesson of lessons) {
      expect(lesson.code).toMatch(new RegExp(`^fr-u${String(lesson.record.unit.no).padStart(2, "0")}-l${String(lesson.record.no).padStart(2, "0")}$`));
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
  });
});
