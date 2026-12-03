"use client";

import { useSyncExternalStore } from "react";
import { reportProblem } from "@/lib/report-error";

/**
 * One sound at a time across the panel: a stored file, a stretch of one (a sentence of a text), or the
 * phone's voice (speechSynthesis). Starting one stops whatever was playing.
 */

let audio: HTMLAudioElement | null = null;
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

/** A sound that did not play goes to «خطاها» under «صدا» (PRD §15.9): learners only hear silence. */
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
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  cancelAnimationFrame(frame);
  current = null;
  emit();
}

/**
 * Plays a file, or the part of it from `fromMs` up to `untilMs`; `rate` below 1 is slower. `onEnd`
 * runs when it plays to the end, not when it is stopped.
 */
export function playFile(id: string, url: string, fromMs = 0, untilMs?: number, rate = 1, onEnd?: () => void) {
  stopPlaying();
  const mine = generation;
  audio ??= new Audio();
  const player = audio;
  player.defaultPlaybackRate = rate;
  player.playbackRate = rate;
  current = id;
  emit();
  const ended = () => {
    if (current !== id || mine !== generation) return;
    finish(id, mine);
    onEnd?.();
  };
  player.onended = ended;
  player.onerror = () => {
    if (mine === generation) {
      const code = player.error?.code ?? 0;
      soundFailed(`A sound file did not play (${MEDIA_ERRORS[code] ?? "unknown"})`, `${pathOf(url)}\n${player.error?.message ?? ""}`.trim());
    }
    finish(id, mine);
  };
  const start = () => {
    if (mine !== generation) return;
    player.currentTime = fromMs / 1000;
    player.play().catch((error: unknown) => {
      // Stopped on purpose before it began: another sound took its place.
      const name = error instanceof DOMException ? error.name : "";
      if (name !== "AbortError" && mine === generation) {
        soundFailed(`The browser refused to play a sound file (${name || "error"})`, `${pathOf(url)}\n${error instanceof Error ? error.message : String(error)}`);
      }
      finish(id, mine);
    });
    if (untilMs === undefined) return;
    const watch = () => {
      if (current !== id || mine !== generation) return;
      if (player.currentTime * 1000 >= untilMs) {
        player.pause();
        ended();
      } else frame = requestAnimationFrame(watch);
    };
    frame = requestAnimationFrame(watch);
  };
  if (player.src.endsWith(url) && player.readyState >= 1) start();
  else {
    player.src = url;
    player.onloadedmetadata = start;
  }
}

/** Where the file being played stands, in milliseconds. */
export const fileAtMs = () => (audio ? audio.currentTime * 1000 : 0);

/** Reads a text with the device's own voice for the language, as the app does when there is no file; `onEnd` as in `playFile`. */
export function speakText(id: string, text: string, language: string, rate = 1, onEnd?: () => void) {
  stopPlaying();
  if (typeof speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance === "undefined") {
    soundFailed("This browser has no voice of its own: an item without a sound file stayed silent", `language: ${language}\n${navigator.userAgent}`);
    return;
  }
  const mine = generation;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = voiceTag[language] ?? language;
  utterance.rate = rate;
  const voices = speechSynthesis.getVoices();
  const voice = voices.find((item) => item.lang.toLowerCase().startsWith(language));
  if (voice) utterance.voice = voice;
  // Without a voice for the language the phone reads with another one, or not at all.
  else if (voices.length > 0) soundFailed(`The phone has no ${language} voice for items without a sound file`, `voices: ${voices.length}\n${navigator.userAgent}`);
  utterance.onend = () => {
    if (current !== id || mine !== generation) return;
    finish(id, mine);
    onEnd?.();
  };
  utterance.onerror = (event) => {
    // Stopped on purpose: another sound or the end of the screen.
    if (event.error !== "interrupted" && event.error !== "canceled" && mine === generation) {
      soundFailed(`The phone's voice failed (${event.error})`, `language: ${language}, voice: ${utterance.voice?.name ?? "default"}\n${navigator.userAgent}`);
    }
    finish(id, mine);
  };
  current = id;
  emit();
  speechSynthesis.speak(utterance);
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
