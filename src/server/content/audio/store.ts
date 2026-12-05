import { joinMp3, readMp3 } from "@/lib/audio/mp3";
import { MAX_MS } from "@/lib/audio/standard";
import { spokenLine } from "@/lib/audio/voices";
import { db } from "@/server/db";
import { readMedia, removeMedia, saveMedia } from "@/server/storage";
import type { Tx } from "../kinds/types";
import { logChange } from "../library/log";
import { entityOf } from "../library/slugs";
import { joinSignature } from "./machine";
import { assetKind, readSlot, slotKey, slugOfSlot, writeSlot, type Slot, type SlotState } from "./slots";

/**
 * Putting audio in a slot, taking a human recording out, and marking a recording as heard (PRD §13.8).
 * Files arrive already in the app's format (the browser prepares them); the server only checks that
 * and stores them. A text's file comes with the start of each sentence, or is joined here from its
 * sentences' files.
 */

export type Which = "machine" | "human";
export type StoreResult =
  | { state: "saved"; assetId: number; url: string; durationMs: number }
  | { state: "missing" }
  | { state: "invalid"; reason: "empty" | "notMp3" | "format" | "tooLong" | "offsets" };

/** Sentence starts: one per sentence, the first at 0, rising, all inside the file. */
const validOffsets = (offsets: number[], count: number, durationMs: number) =>
  offsets.length === count && offsets[0] === 0 && offsets.every((value, index) => Number.isInteger(value) && value < durationMs && (index === 0 || value > offsets[index - 1]));

const entityOfSlot = (slot: Slot) => entityOf[slugOfSlot[slot.kind]];

async function logAudio(tx: Tx, adminId: number, slot: Slot, which: Which, before: number | null, after: number | null) {
  await logChange(tx, adminId, {
    action: "audio",
    entity: entityOfSlot(slot),
    entityId: slot.id,
    before: { slot: slotKey(slot), which, asset: before },
    after: { slot: slotKey(slot), which, asset: after },
  });
}

export async function storeAudio(input: {
  slot: Slot;
  bytes: Uint8Array;
  which: Which;
  adminId: number;
  /** The person who recorded it has listened to it already (PRD §13.8). */
  heard?: boolean;
  offsetsMs?: number[];
  voice?: string | null;
}): Promise<StoreResult> {
  const { slot, bytes, which, adminId } = input;
  const state = await readSlot(db, slot);
  if (!state) return { state: "missing" };
  const info = readMp3(bytes);
  if (!info.ok) return { state: "invalid", reason: info.reason };
  if (info.durationMs > MAX_MS[slot.kind]) return { state: "invalid", reason: "tooLong" };
  const offsets = input.offsetsMs ?? [];
  if (slot.kind === "text" && !validOffsets(offsets, state.sentenceIds?.length ?? 0, info.durationMs)) return { state: "invalid", reason: "offsets" };

  const url = await saveMedia("audio", bytes, "mp3");
  return db.$transaction(async (tx) => {
    const now = new Date();
    const asset = await tx.audioAsset.create({
      data: {
        kind: assetKind[slot.kind],
        url,
        source: which === "human" ? "human" : "tts",
        voice: input.voice ?? null,
        duration_ms: info.durationMs,
        uploaded_by: adminId,
        ...(input.heard ? { listened_by: adminId, listened_at: now } : {}),
      },
    });
    const fresh = (await readSlot(tx, slot)) ?? state;
    await writeSlot(tx, slot, which, asset.id, offsets);
    await logAudio(tx, adminId, slot, which, which === "human" ? fresh.humanId : fresh.machineId, asset.id);
    return { state: "saved" as const, assetId: asset.id, url, durationMs: info.durationMs };
  });
}

/** «برداشتن صدای انسانی»: the machine file plays again; the human file stays in the log. */
export async function removeHumanAudio(slot: Slot, adminId: number) {
  return db.$transaction(async (tx) => {
    const state = await readSlot(tx, slot);
    if (!state) return { state: "missing" as const };
    if (state.humanId === null) return { state: "done" as const };
    await writeSlot(tx, slot, "human", null);
    await logAudio(tx, adminId, slot, "human", state.humanId, null);
    return { state: "done" as const };
  });
}

/** «شنیدم، درست است» (PRD §13.4), or taking it back. */
export async function markHeard(assetId: number, adminId: number, heard = true) {
  const found = await db.audioAsset.findUnique({ where: { id: assetId }, select: { id: true } });
  if (!found) return { state: "missing" as const };
  await db.audioAsset.update({ where: { id: assetId }, data: heard ? { listened_by: adminId, listened_at: new Date() } : { listened_by: null, listened_at: null } });
  return { state: "done" as const };
}

/**
 * «هم‌زمان‌سازی» again on a text file already stored: only the start of each sentence changes
 * (PRD §13.8).
 */
export async function setTextOffsets(textId: number, which: Which, offsetsMs: number[], adminId: number) {
  return db.$transaction(async (tx) => {
    const state = await readSlot(tx, { kind: "text", id: textId });
    const assetId = which === "human" ? state?.humanId : state?.machineId;
    if (!state || !assetId) return { state: "missing" as const };
    const asset = await tx.audioAsset.findUniqueOrThrow({ where: { id: assetId }, select: { duration_ms: true } });
    if (!validOffsets(offsetsMs, state.sentenceIds?.length ?? 0, asset.duration_ms ?? 0)) return { state: "invalid" as const };
    const column = which === "human" ? "human_sentence_offsets_ms" : "sentence_offsets_ms";
    const row = await tx.text.findUniqueOrThrow({ where: { id: textId }, select: { sentence_offsets_ms: true, human_sentence_offsets_ms: true } });
    const before = row[column];
    if (before.length === offsetsMs.length && before.every((value, index) => value === offsetsMs[index])) return { state: "done" as const };
    await tx.text.update({ where: { id: textId }, data: { [column]: offsetsMs } });
    const slot = slotKey({ kind: "text", id: textId });
    await logChange(tx, adminId, { action: "audio", entity: "text", entityId: textId, before: { slot, which, offsets: before }, after: { slot, which, offsets: offsetsMs } });
    return { state: "done" as const };
  });
}

export type JoinResult = StoreResult | { state: "incomplete"; missing: number[] };

/**
 * A text's file made from its sentences' files, one after another with a short pause, with the start
 * of each sentence (PRD §13.8). Human: every sentence needs a fresh human recording; machine: a fresh
 * machine file. Heard when every sentence file was heard.
 */
export async function joinTextAudio(textId: number, which: Which, adminId: number): Promise<JoinResult> {
  const text = await db.text.findUnique({ where: { id: textId }, select: { sentence_ids: true } });
  if (!text) return { state: "missing" };
  const sentences = await db.sentence.findMany({ where: { id: { in: text.sentence_ids } }, select: { id: true, audio_id: true, human_audio_id: true } });
  const assetIds = new Map(sentences.map((row) => [row.id, which === "human" ? row.human_audio_id : row.audio_id]));
  const assets = new Map(
    (await db.audioAsset.findMany({ where: { id: { in: [...assetIds.values()].filter((id): id is number => id !== null) } } })).map((asset) => [asset.id, asset]),
  );
  const parts: Uint8Array[] = [];
  const missing: number[] = [];
  let heard = true;
  for (const sentenceId of text.sentence_ids) {
    const asset = assets.get(assetIds.get(sentenceId) ?? -1);
    const bytes = asset && !asset.stale ? await readMedia(asset.url) : null;
    if (!asset || !bytes || !readMp3(bytes).ok) {
      missing.push(sentenceId);
      continue;
    }
    heard &&= asset.listened_at !== null;
    parts.push(bytes);
  }
  if (missing.length > 0) return { state: "incomplete", missing };
  const joined = joinMp3(parts);
  const result = await storeAudio({ slot: { kind: "text", id: textId }, bytes: joined.bytes, which, adminId, offsetsMs: joined.offsetsMs });
  if (result.state === "saved" && heard) await markHeard(result.assetId, adminId);
  return result;
}

// ───────────────────────────── machine voice (scripts/audio) ─────────────────────────────

/**
 * What a slot says now, as the machine voice's `made_from`: the line it reads, or for a text the
 * sentence files its file joins (null while one of them has no machine file).
 */
async function madeFromNow(tx: Tx, state: SlotState): Promise<string | null> {
  if (state.slot.kind !== "text") return spokenLine(state.speak);
  const ids = state.sentenceIds ?? [];
  const rows = await tx.sentence.findMany({ where: { id: { in: ids } }, select: { id: true, audio_id: true } });
  const files = new Map(rows.map((row) => [row.id, row.audio_id]));
  const parts = ids.map((id) => files.get(id) ?? null);
  return ids.length > 0 && parts.every((part) => part !== null) ? joinSignature(parts as number[]) : null;
}

/**
 * The generator works in the background and can wait: on a busy server a connection took more than Prisma's two
 * seconds to come, and the file was thrown away ("Unable to start a transaction in the given time", 3 Dec 2026).
 */
const MACHINE_TRANSACTION = { maxWait: 30_000, timeout: 60_000 };

export type MachineResult = { state: "saved"; assetId: number } | { state: "changed" } | { state: "missing" } | { state: "invalid"; reason: string };

/**
 * A file the machine voice made for a slot. It goes in only if the slot still says `madeFrom`; a
 * teacher's edit in the meantime wins and the file is thrown away. The human file is never touched,
 * and a teacher's «don't make it again» for the slot is gone once a new file is in.
 */
export async function storeMachineAudio(input: { slot: Slot; bytes: Uint8Array; voice: string; madeFrom: string; offsetsMs?: number[] }): Promise<MachineResult> {
  const { slot, bytes } = input;
  const info = readMp3(bytes);
  if (!info.ok) return { state: "invalid", reason: info.reason };
  if (info.durationMs > MAX_MS[slot.kind]) return { state: "invalid", reason: "tooLong" };
  const url = await saveMedia("audio", bytes, "mp3");
  let result: MachineResult;
  try {
    result = await db.$transaction(async (tx): Promise<MachineResult> => {
      const state = await readSlot(tx, slot);
      if (!state) return { state: "missing" };
      if ((await madeFromNow(tx, state)) !== input.madeFrom) return { state: "changed" };
      const offsets = input.offsetsMs ?? [];
      if (slot.kind === "text" && !validOffsets(offsets, state.sentenceIds?.length ?? 0, info.durationMs)) return { state: "invalid", reason: "offsets" };
      const asset = await tx.audioAsset.create({
        data: { kind: assetKind[slot.kind], url, source: "tts", voice: input.voice, made_from: input.madeFrom, duration_ms: info.durationMs },
      });
      await writeSlot(tx, slot, "machine", asset.id, offsets);
      await tx.audioDeclined.deleteMany({ where: { slot: slotKey(slot) } });
      return { state: "saved", assetId: asset.id };
    }, MACHINE_TRANSACTION);
  } catch (error) {
    await removeMedia(url);
    throw error;
  }
  if (result.state !== "saved") await removeMedia(url);
  return result;
}

/**
 * A text's machine file: its sentences' machine files joined, with the start of each sentence. `parts`
 * are the files the plan saw; if any changed since, nothing is stored and the next look plans again.
 */
export async function joinMachineText(textId: number, parts: number[], madeFrom: string): Promise<MachineResult> {
  const assets = new Map((await db.audioAsset.findMany({ where: { id: { in: parts } } })).map((asset) => [asset.id, asset]));
  const pieces: Uint8Array[] = [];
  for (const id of parts) {
    const asset = assets.get(id);
    const bytes = asset && !asset.stale ? await readMedia(asset.url) : null;
    if (!bytes || !readMp3(bytes).ok) return { state: "changed" };
    pieces.push(bytes);
  }
  const voices = [...new Set(parts.map((id) => assets.get(id)?.voice).filter((voice): voice is string => Boolean(voice)))];
  const joined = joinMp3(pieces);
  return storeMachineAudio({ slot: { kind: "text", id: textId }, bytes: joined.bytes, voice: voices.join("+"), madeFrom, offsetsMs: joined.offsetsMs });
}

/**
 * «برداشتن صدای ماشینی»: the slot's machine file goes out and is not made again while the slot says
 * the same thing (DECISIONS.md). A human file still plays; without one, the phone's voice reads it.
 */
export async function removeMachineAudio(slot: Slot, adminId: number) {
  return db.$transaction(async (tx) => {
    const state = await readSlot(tx, slot);
    if (!state) return { state: "missing" as const };
    if (state.machineId === null) return { state: "done" as const };
    // Not again for what the slot says now (for a text: from these sentence files).
    const asset = await tx.audioAsset.findUnique({ where: { id: state.machineId }, select: { made_from: true } });
    const madeFrom = (await madeFromNow(tx, state)) ?? asset?.made_from ?? "";
    await writeSlot(tx, slot, "machine", null);
    const key = slotKey(slot);
    await tx.audioDeclined.upsert({
      where: { slot: key },
      create: { slot: key, made_from: madeFrom, declined_by: adminId },
      update: { made_from: madeFrom, declined_by: adminId, created_at: new Date() },
    });
    await logAudio(tx, adminId, slot, "machine", state.machineId, null);
    return { state: "done" as const };
  });
}

/** «دوباره بساز»: the machine voice may fill the slot again on its next look. */
export async function allowMachineAudio(slot: Slot) {
  await db.audioDeclined.deleteMany({ where: { slot: slotKey(slot) } });
  return { state: "done" as const };
}
