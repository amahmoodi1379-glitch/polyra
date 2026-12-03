"use client";

import { fileAtMs, playFile, speakText, stopPlaying, unlockSound, useDeviceVoice, usePlaying } from "@/components/admin/audio/player";
import type { Speak } from "@/engine/content";
import { reportProblem } from "@/lib/report-error";

/**
 * Sound in the learner app (PRD §3.5, §13.8): the stored file when there is one, else the phone's own
 * voice for the language. One sound at a time; «آهسته» plays it slower.
 */

/** Playback rates: a file, and the phone's voice, which reads a little slower than it speaks by default. */
export const RATE = { file: 1, fileSlow: 0.75, voice: 0.92, voiceSlow: 0.62 } as const;

/**
 * Plays a sound; `onEnd` runs when it played to its end, not when something stopped it. A file that cannot be played
 * (gone from the server, or refused) is read by the phone's voice instead, so a word is never silent for that reason.
 */
export function say(id: string, speak: Speak, slow = false, onEnd?: () => void) {
  const voice = () => speakText(id, speak.text, speak.lang, slow ? RATE.voiceSlow : RATE.voice, onEnd);
  if (speak.url) playFile(id, speak.url, 0, undefined, slow ? RATE.fileSlow : RATE.file, onEnd, voice);
  else {
    // Every published item should have a machine-voice file; one without it is read by the phone, which
    // may have no voice for the language. Sent once per page, so «خطاها» shows how often learners meet it.
    void reportProblem(
      "sound",
      "An item had no sound file, so the phone's voice read it",
      `sound: ${id}\ntext: ${speak.text.slice(0, 120)}\nlanguage: ${speak.lang}`,
    );
    voice();
  }
}

/** A sound that needs the phone's voice: no stored file. */
export const needsVoice = (speak: Speak | null | undefined) => !!speak && !speak.url;

export { fileAtMs, playFile, stopPlaying as hush, unlockSound, useDeviceVoice, usePlaying };
