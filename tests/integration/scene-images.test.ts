/**
 * «تصویرها» (PRD §8ج.7): a scene's picture is kept as a WebP no larger than the phone needs and takes the place of the one
 * before it; what is not a picture, or a scene that does not exist, is refused; the learner's lesson shows the picture.
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { IMAGE_SIDE, removeSceneImage, saveSceneImage, sceneImages } from "@/server/content/images";
import { readMedia } from "@/server/storage";
import { resetDb, testDb } from "./db";

const storage = mkdtempSync(join(tmpdir(), "polyra-images-"));
process.env.STORAGE_DIR = storage;

beforeEach(resetDb);
afterAll(async () => {
  await testDb.$disconnect();
  rmSync(storage, { recursive: true, force: true });
});

const picture = (side: number) =>
  sharp({ create: { width: side, height: side, channels: 3, background: { r: 240, g: 82, b: 127 } } })
    .png()
    .toBuffer()
    .then((buffer) => new Uint8Array(buffer));

async function lesson(code: string, prompt: string | null) {
  return testDb.pathLesson.create({
    data: { language: "fr", status: "published", code, order_no: 1, unit_no: 1, lesson_no: 1, title_fa: "یک قهوه، لطفاً!", body: { scene: prompt ? { image_prompt: prompt } : null } },
  });
}

describe("scene pictures (PRD §8ج.7)", () => {
  it("keeps an upload as a smaller WebP, replaces the one before, and lists the scene with its prompt", async () => {
    await lesson("fr-u01-l01", "Warm editorial picture-book illustration…\n\nScene: a café.");
    expect((await sceneImages("fr")).map((row) => [row.slot, row.image])).toEqual([["path:fr-u01-l01", null]]);

    const first = await saveSceneImage("fr", "path:fr-u01-l01", await picture(1600), 1);
    expect(first.ok).toBe(true);
    const row = await testDb.contentImage.findFirstOrThrow({ where: { slot: "path:fr-u01-l01" } });
    expect([row.width, row.height]).toEqual([IMAGE_SIDE, IMAGE_SIDE]);
    expect(row.file_path).toMatch(/^\/media\/images\/.+\.webp$/);
    const stored = await readMedia(row.file_path);
    expect((await sharp(stored!).metadata()).format).toBe("webp");

    const second = await saveSceneImage("fr", "path:fr-u01-l01", await picture(400), 1);
    expect(second.ok).toBe(true);
    expect(await testDb.contentImage.count()).toBe(1);
    expect(await readMedia(row.file_path)).toBeNull();
    const [listed] = await sceneImages("fr");
    expect(listed.image?.width).toBe(400);
    expect(listed.prompt).toContain("Scene: a café.");
  });

  it("refuses what is not a picture and a scene that does not exist; «حذف» takes the picture and its file away", async () => {
    await lesson("fr-u01-l01", "Scene: a café.");
    expect(await saveSceneImage("fr", "path:fr-u01-l01", new TextEncoder().encode("not a picture"), 1)).toEqual({ ok: false, error: "image" });
    expect(await saveSceneImage("fr", "path:fr-u09-l09", await picture(200), 1)).toEqual({ ok: false, error: "slot" });
    expect(await saveSceneImage("de", "path:fr-u01-l01", await picture(200), 1)).toEqual({ ok: false, error: "slot" });
    const saved = await saveSceneImage("fr", "path:fr-u01-l01", await picture(200), 1);
    expect(saved.ok && (await readMedia(saved.url))).toBeTruthy();
    expect(await removeSceneImage("fr", "path:fr-u01-l01")).toBe(true);
    expect(await testDb.contentImage.count()).toBe(0);
    expect(saved.ok && (await readMedia(saved.url))).toBeNull();
  });

  it("a lesson without a scene asks for no picture", async () => {
    await lesson("fr-u01-l01", null);
    expect(await sceneImages("fr")).toEqual([]);
  });
});
