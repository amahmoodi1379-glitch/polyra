"use client";

import { useSyncExternalStore } from "react";
import { reportProblem } from "@/lib/report-error";

/**
 * One sound at a time across the panel and the learner app: a stored file, a stretch of one (a sentence of a text), or
 * the phone's voice (speechSynthesis). Starting one stops whatever was playing.
 *
 * Phones only play sound that a tap started (DECISIONS.md 3 Dec 2026): `play()` is called inside the tap, never after
 * the file has loaded, and the first tap anywhere in the app unlocks the one audio element and the voice
 * (`unlockSound`), so a card that speaks by itself a moment later is heard too, on an iPhone as well.
 */

let audio: HTMLAudioElement | null = null;
/** The utterance being spoken, kept so the browser does not drop it before its end (Chrome then never says it ended). */
let utterance: SpeechSynthesisUtterance | null = null;
let current: string | null = null;
let frame = 0;
/** Goes up with every stop, so a late event of an older sound changes nothing. */
let generation = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const voiceTag: Record<string, string> = { fr: "fr-FR", de: "de-DE" };

const MEDIA_ERRORS: Record<number, string> = { 1: "aborted", 2: "network", 3: "decode", 4: "format not supported or file missing" };

/** The path of a file's address, without the host, for a report. */
const pathOf = (url: string) => {
  try {
    return new URL(url, window.location.href).pathname;
  } catch {
    return url;
  }
};

/** A sound that did not play goes to «خطاها» under «صدا» (PRD §15.9): learners only hear silence or another voice. */
function soundFailed(message: string, detail: string) {
  void reportProblem("sound", message, detail);
}

function finish(id: string, of: number) {
  if (current !== id || of !== generation) return;
  current = null;
  cancelAnimationFrame(frame);
  emit();
}

export function stopPlaying() {
  generation++;
  audio?.pause();
  // Only when it speaks: a cancel right before the next speak makes some Android phones drop that one too.
  if (typeof speechSynthesis !== "undefined" && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel();
  utterance = null;
  cancelAnimationFrame(frame);
  current = null;
  emit();
}

const element = () => {
  if (!audio) {
    audio = new Audio();
    audio.preload = "auto";
  }
  return audio;
};

/** A tenth of a second of silence (a WAV file made here), played by the first tap to unlock the audio element. */
function silence() {
  const samples = 800;
  const bytes = new Uint8Array(44 + samples);
  const view = new DataView(bytes.buffer);
  const text = (at: number, value: string) => [...value].forEach((char, i) => view.setUint8(at + i, char.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + samples, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 8000, true);
  view.setUint32(28, 8000, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  text(36, "data");
  view.setUint32(40, samples, true);
  bytes.fill(128, 44);
  return URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
}

/** Whether the audio element has played once after a tap; from then on it plays without one. */
let unlocked = false;
let silent: string | null = null;
/**
 * Called by taps until it worked once (src/components/learn/sound-unlock.tsx): plays silence on the audio element and
 * says nothing with the voice. Safari on the iPhone then lets both play later without a tap of their own, as when a
 * card speaks by itself.
 */
export function unlockSound() {
  if (unlocked) return;
  const player = element();
  if (current === null) {
    silent ??= silence();
    if (player.src !== silent) player.src = silent;
    player
      .play()
      .then(() => (unlocked = true))
      .catch(() => undefined);
  }
  if (typeof speechSynthesis === "undefined") return;
  speechSynthesis.getVoices();
  // Only an iPhone or iPad needs its voice's first words inside a tap; elsewhere a quiet line could cut off the first real one.
  const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (apple && !speechSynthesis.speaking) {
    const quiet = new SpeechSynthesisUtterance(" ");
    quiet.volume = 0;
    speechSynthesis.speak(quiet);
  }
}

const sameFile = (player: HTMLAudioElement, url: string) => !!player.src && player.src === new URL(url, window.location.href).href;

/**
 * Plays a file, or the part of it from `fromMs` up to `untilMs`; `rate` below 1 is slower. `onEnd`
 * runs when it plays to the end, not when it is stopped. `onFail` runs when the file cannot be played (not found, not
 * readable, or the browser refused to play without a tap), so the caller can say it another way.
 */
export function playFile(id: string, url: string, fromMs = 0, untilMs?: number, rate = 1, onEnd?: () => void, onFail?: () => void) {
  stopPlaying();
  const mine = generation;
  const player = element();
  current = id;
  emit();
  const ended = () => {
    if (current !== id || mine !== generation) return;
    finish(id, mine);
    onEnd?.();
  };
  const failed = (message: string, detail: string) => {
    if (current !== id || mine !== generation) return;
    soundFailed(message, `${pathOf(url)}\n${detail}`.trim());
    finish(id, mine);
    onFail?.();
  };
  player.onended = ended;
  player.onerror = () => failed(`A sound file did not play (${MEDIA_ERRORS[player.error?.code ?? 0] ?? "unknown"})`, player.error?.message ?? "");
  player.onloadedmetadata = null;
  // A file that failed once (a moment the server did not answer) is asked for again: the same element otherwise keeps
  // the failure and every later play of that file failed at once ("no supported sources", 3–5 Dec 2026).
  if (!sameFile(player, url) || player.error) {
    player.src = url;
    // Before the file's length is known the start is kept for later by the browser; some older ones ignore it.
    if (fromMs > 0) {
      player.onloadedmetadata = () => {
        if (mine === generation && player.currentTime * 1000 < fromMs - 50) player.currentTime = fromMs / 1000;
      };
    }
  }
  player.defaultPlaybackRate = rate;
  player.playbackRate = rate;
  try {
    player.currentTime = fromMs / 1000;
  } catch {
    // Set once the file's length is known (above).
  }
  // Inside the tap that asked for it: Safari on the iPhone plays only then, and it waits for the file by itself.
  player.play().then(
    () => (unlocked = true),
    (error: unknown) => {
      // A newer sound or a stop took its place: nothing failed.
      const name = error instanceof DOMException ? error.name : "";
      if (name === "AbortError") return;
      // The browser waits for a first tap on a page just opened: the learner taps the sound button, nothing to fix.
      if (name === "NotAllowedError") {
        if (current === id && mine === generation) {
          finish(id, mine);
          onFail?.();
        }
        return;
      }
      failed(`The browser refused to play a sound file (${name || "error"})`, error instanceof Error ? error.message : String(error));
    },
  );
  if (untilMs === undefined) return;
  const watch = () => {
    if (current !== id || mine !== generation) return;
    if (player.currentTime * 1000 >= untilMs) {
      player.pause();
      ended();
    } else frame = requestAnimationFrame(watch);
  };
  frame = requestAnimationFrame(watch);
}

/** Where the file being played stands, in milliseconds. */
export const fileAtMs = () => (audio ? audio.currentTime * 1000 : 0);

/**
 * The phone's voice for a language: its own country's (fr-FR, de-DE) before another's, and one on the device before one
 * that needs the internet (Chrome's «Google» voices on a computer need Google's servers, which may not answer from Iran).
 */
function voiceFor(language: string): SpeechSynthesisVoice | null {
  const tag = (voiceTag[language] ?? language).toLowerCase();
  const voices = speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().replace("_", "-").startsWith(language));
  const score = (voice: SpeechSynthesisVoice) => (voice.localService ? 2 : 0) + (voice.lang.toLowerCase().replace("_", "-") === tag ? 1 : 0);
  return voices.sort((a, b) => score(b) - score(a))[0] ?? null;
}

/** Reads a text with the device's own voice for the language, as the app does when there is no file; `onEnd` as in `playFile`. */
export function speakText(id: string, text: string, language: string, rate = 1, onEnd?: () => void) {
  stopPlaying();
  if (typeof speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance === "undefined") {
    soundFailed("This browser has no voice of its own: an item without a sound file stayed silent", `language: ${language}\n${navigator.userAgent}`);
    return;
  }
  const mine = generation;
  const spoken = new SpeechSynthesisUtterance(text);
  spoken.lang = voiceTag[language] ?? language;
  spoken.rate = rate;
  const voice = voiceFor(language);
  if (voice) spoken.voice = voice;
  // Without a voice for the language the phone reads with another one, or not at all.
  else if (speechSynthesis.getVoices().length > 0) {
    soundFailed(`The phone has no ${language} voice for items without a sound file`, `voices: ${speechSynthesis.getVoices().length}\n${navigator.userAgent}`);
  }
  spoken.onend = () => {
    if (utterance === spoken) utterance = null;
    if (current !== id || mine !== generation) return;
    finish(id, mine);
    onEnd?.();
  };
  spoken.onerror = (event) => {
    // Stopped on purpose (another sound, the end of the screen), or the browser waits for a first tap on a page just
    // opened ("not-allowed"): the learner taps the sound button. Neither is a fault to fix.
    if (event.error !== "interrupted" && event.error !== "canceled" && event.error !== "not-allowed" && mine === generation) {
      soundFailed(`The phone's voice failed (${event.error})`, `language: ${language}, voice: ${spoken.voice?.name ?? "default"}\n${navigator.userAgent}`);
    }
    finish(id, mine);
  };
  utterance = spoken;
  current = id;
  emit();
  speechSynthesis.speak(spoken);
  // Chrome can be left paused after a cancel, and then says nothing.
  if (speechSynthesis.paused) speechSynthesis.resume();
}

/** Whether the sound with this id is playing now. */
export function usePlaying(id: string) {
  return useSyncExternalStore(
    subscribe,
    () => current === id,
    () => false,
  );
}

let voicesSettled = false;
function subscribeVoices(listener: () => void) {
  if (typeof speechSynthesis === "undefined") return () => {};
  speechSynthesis.addEventListener("voiceschanged", listener);
  // Some browsers never announce their voices when they have none at all.
  const timer = window.setTimeout(() => {
    voicesSettled = true;
    listener();
  }, 1500);
  return () => {
    speechSynthesis.removeEventListener("voiceschanged", listener);
    window.clearTimeout(timer);
  };
}

/** Whether this browser has a voice for the language; null until the browser has listed its voices. */
export function useDeviceVoice(language: string) {
  return useSyncExternalStore(
    subscribeVoices,
    () => {
      if (typeof speechSynthesis === "undefined") return false;
      const voices = speechSynthesis.getVoices();
      if (voices.length === 0 && !voicesSettled) return null;
      return voices.some((voice) => voice.lang.toLowerCase().startsWith(language));
    },
    () => null,
  );
}
