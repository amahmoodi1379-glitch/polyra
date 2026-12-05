import { getCurrentDevice } from "@/server/auth/session";
import { IMAGE_MAX_BYTES, saveSceneImage } from "@/server/content/images";
import { logError } from "@/server/errors";

export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

/**
 * A scene picture from «تصویرها» (src/server/content/images.ts): POST ?language=fr&slot=path:<code>, the file as the body.
 * A route, not an action, because a picture may be larger than an action takes.
 */
export async function POST(request: Request) {
  const current = await getCurrentDevice();
  if (!current?.user.is_admin) return json({ error: "auth" }, 401);
  const query = new URL(request.url).searchParams;
  const language = query.get("language") ?? "";
  const slot = query.get("slot") ?? "";
  if (language !== "fr" && language !== "de") return json({ error: "slot" }, 400);
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > IMAGE_MAX_BYTES) return json({ error: "size" }, 413);
  try {
    const bytes = new Uint8Array(await request.arrayBuffer());
    const result = await saveSceneImage(language, slot, bytes, current.user.id);
    return result.ok ? json({ url: result.url }) : json({ error: result.error }, result.error === "slot" ? 404 : 400);
  } catch (error) {
    const code = await logError("images.upload", error, { userId: current.user.id });
    return json({ error: "failed", code }, 500);
  }
}
