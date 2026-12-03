"use client";

import { useEffect } from "react";
import { unlockSound } from "./speak";

const EVENTS = ["touchend", "click", "keydown"] as const;

/**
 * Lets the app's sound play without a tap of its own (a card that speaks by itself): the first taps anywhere unlock the
 * audio element and the phone's voice (`unlockSound`, a no-op once it worked). Safari on the iPhone needs it.
 */
export function SoundUnlock() {
  useEffect(() => {
    const tap = () => unlockSound();
    for (const name of EVENTS) document.addEventListener(name, tap, { capture: true, passive: true });
    return () => {
      for (const name of EVENTS) document.removeEventListener(name, tap, { capture: true });
    };
  }, []);
  return null;
}
