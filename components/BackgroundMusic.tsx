"use client";

import { useEffect, useRef } from "react";
import { AUDIO_SRC } from "@/lib/constants";

export function BackgroundMusic() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    const audio = new Audio(AUDIO_SRC);
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = 0.45;
    audioRef.current = audio;

    const tryPlay = () => {
      if (startedRef.current || !audioRef.current) return;
      audioRef.current
        .play()
        .then(() => {
          startedRef.current = true;
          cleanupListeners();
        })
        .catch(() => {
          // Browser blocked autoplay before user gesture; will retry on first tap/interaction
        });
    };

    const cleanupListeners = () => {
      window.removeEventListener("pointerdown", tryPlay);
      window.removeEventListener("touchstart", tryPlay);
      window.removeEventListener("click", tryPlay);
      window.removeEventListener("keydown", tryPlay);
      window.removeEventListener("wedding:start-music", tryPlay);
    };

    // Attempt immediate autoplay on load
    tryPlay();

    // Fallback for mobile browsers (iOS Safari / Chrome / WhatsApp) on first gesture
    window.addEventListener("pointerdown", tryPlay, { passive: true });
    window.addEventListener("touchstart", tryPlay, { passive: true });
    window.addEventListener("click", tryPlay, { passive: true });
    window.addEventListener("keydown", tryPlay, { passive: true });
    window.addEventListener("wedding:start-music", tryPlay);

    return () => {
      cleanupListeners();
      audio.pause();
      audio.src = "";
      audioRef.current = null;
    };
  }, []);

  return null;
}
