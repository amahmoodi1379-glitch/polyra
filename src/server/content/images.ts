import sharp, { type OutputInfo } from "sharp";
import { db } from "@/server/db";
import { removeMedia, saveMedia } from "@/server/storage";

/**
 * The pictures of the A1 path's scenes (PRD §8ج.7). Claude writes each scene's prompt in the content files; the owner makes
 * the picture with it and uploads it on «تصویرها», the one place where the panel takes something in (owner, 5 Dec 2026).
 * A picture is kept as WebP no larger than the phone needs, so a lesson stays light on a slow connection.
 */

/** The longest side a scene picture is kept at: twice a phone's column, sharp on any screen. */
export const IMAGE_SIDE = 1024;
/** What an upload may weigh before it is made smaller. */
export const IMAGE_MAX_BYTES = 15 * 1024 * 1024;

export const sceneSlot = (code: string) => `path:${code}`;

type PathBody = { scene?: { image_prompt?: string | null } | null };

export type SceneImageRow = {
  code: string;
  slot: string;
  unit: number;
  lesson: number;
  title: string;
  /** The ready prompt: the book's style, the scene and how its people look. */
  prompt: string;
  image: { url: string; width: number; height: number; at: Date } | null;
};

/** Every scene of the path in the language's order, with its prompt and its picture if there is one. */
export async function sceneImages(language: string): Promise<SceneImageRow[]> {
  const [lessons, images] = await Promise.all([
    db.pathLesson.findMany({ where: { language, status: { not: "retired" } }, orderBy: { order_no: "asc" }, select: { code: true, unit_no: true, lesson_no: true, title_fa: true, body: true } }),
    db.contentImage.findMany({ where: { language, slot: { startsWith: "path:" } } }),
  ]);
  const bySlot = new Map(images.map((image) => [image.slot, image]));
  return lessons.flatMap((lesson) => {
    const prompt = (lesson.body as PathBody).scene?.image_prompt;
    if (!prompt) return [];
    const slot = sceneSlot(lesson.code);
    const image = bySlot.get(slot);
    return [
      {
        code: lesson.code,
        slot,
        unit: lesson.unit_no,
        lesson: lesson.lesson_no,
        title: lesson.title_fa,
        prompt,
        image: image ? { url: image.file_path, width: image.width, height: image.height, at: image.created_at } : null,
      },
    ];
  });
}

export type ImageResult = { ok: true; url: string } | { ok: false; error: "slot" | "size" | "image" };

/** Keeps an uploaded picture for a scene, in place of the one it had. Refuses what is not a picture. */
export async function saveSceneImage(language: string, slot: string, bytes: Uint8Array, userId: number): Promise<ImageResult> {
  const code = slot.startsWith("path:") ? slot.slice(5) : "";
  const lesson = code ? await db.pathLesson.findFirst({ where: { language, code }, select: { id: true } }) : null;
  if (!lesson) return { ok: false, error: "slot" };
  if (bytes.byteLength === 0 || bytes.byteLength > IMAGE_MAX_BYTES) return { ok: false, error: "size" };
  let made: { data: Buffer; info: OutputInfo };
  try {
    made = await sharp(bytes, { limitInputPixels: 64_000_000 })
      .rotate()
      .resize({ width: IMAGE_SIDE, height: IMAGE_SIDE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    return { ok: false, error: "image" };
  }
  const url = await saveMedia("images", new Uint8Array(made.data), "webp");
  const before = await db.contentImage.findUnique({ where: { language_slot: { language, slot } } });
  try {
    await db.contentImage.upsert({
      where: { language_slot: { language, slot } },
      create: { language, slot, file_path: url, width: made.info.width, height: made.info.height, uploaded_by: userId },
      update: { file_path: url, width: made.info.width, height: made.info.height, uploaded_by: userId, created_at: new Date() },
    });
  } catch (error) {
    await removeMedia(url);
    throw error;
  }
  if (before && before.file_path !== url) await removeMedia(before.file_path);
  return { ok: true, url };
}

/** Takes a scene's picture away: the lesson shows its scene without one. */
export async function removeSceneImage(language: string, slot: string): Promise<boolean> {
  const row = await db.contentImage.findUnique({ where: { language_slot: { language, slot } } });
  if (!row) return false;
  await db.contentImage.delete({ where: { id: row.id } });
  await removeMedia(row.file_path);
  return true;
}
