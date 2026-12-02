"use client";

import { useCallback, useEffect, useRef } from "react";
import { type MotionValue, useMotionValueEvent } from "framer-motion";

export interface FrameCanvasProps {
  frames: string[];
  progress: MotionValue<number>;
  onLoadProgress: (pct: number, isReady: boolean) => void;
  reducedMotion?: boolean;
}

interface NetworkInformationLike {
  effectiveType?: string;
  saveData?: boolean;
}

function getAdaptiveStride(): number {
  if (typeof navigator === "undefined") return 1;
  const nav = navigator as Navigator & { connection?: NetworkInformationLike };
  const conn = nav.connection;
  if (!conn) return 1;
  if (conn.saveData) return 3;
  if (conn.effectiveType === "slow-2g" || conn.effectiveType === "2g") return 3;
  if (conn.effectiveType === "3g") return 2;
  return 1;
}

export default function FrameCanvas({
  frames,
  progress,
  onLoadProgress,
  reducedMotion = false,
}: FrameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<(HTMLImageElement | null)[]>([]);
  const currentFrameRef = useRef<number>(0);
  const lastDrawnFrameRef = useRef<number>(-1);
  const rafRef = useRef<number | null>(null);

  const drawFrame = useCallback(
    (index: number, force = false) => {
      const canvas = canvasRef.current;
      if (!canvas || frames.length === 0) return;

      const safeIdx = Math.max(0, Math.min(frames.length - 1, index));

      // Find nearest decoded frame (preferring exact, then searching outward)
      let resolvedIdx = -1;
      const direct = imagesRef.current[safeIdx];
      if (direct && direct.complete && direct.naturalWidth > 0) {
        resolvedIdx = safeIdx;
      } else {
        for (let offset = 1; offset < frames.length; offset++) {
          const back = safeIdx - offset;
          if (back >= 0) {
            const candidate = imagesRef.current[back];
            if (candidate && candidate.complete && candidate.naturalWidth > 0) {
              resolvedIdx = back;
              break;
            }
          }
          const fwd = safeIdx + offset;
          if (fwd < frames.length) {
            const candidate = imagesRef.current[fwd];
            if (candidate && candidate.complete && candidate.naturalWidth > 0) {
              resolvedIdx = fwd;
              break;
            }
          }
        }
      }

      if (resolvedIdx === -1) return;
      if (!force && lastDrawnFrameRef.current === resolvedIdx) return;

      const img = imagesRef.current[resolvedIdx];
      if (!img) return;

      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);

      if (targetW === 0 || targetH === 0) return;

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const imgAspect = img.naturalWidth / img.naturalHeight;
      const canvasAspect = targetW / targetH;

      let drawW = targetW;
      let drawH = targetH;
      let offsetX = 0;
      let offsetY = 0;

      if (imgAspect > canvasAspect) {
        drawH = targetH;
        drawW = targetH * imgAspect;
        offsetX = (targetW - drawW) / 2;
      } else {
        drawW = targetW;
        drawH = targetW / imgAspect;
        offsetY = (targetH - drawH) / 2;
      }

      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
      lastDrawnFrameRef.current = resolvedIdx;
    },
    [frames.length]
  );

  // Adaptive priority + batched preloading for smooth low-internet experience
  useEffect(() => {
    if (frames.length === 0) {
      onLoadProgress(100, true);
      return;
    }

    let cancelled = false;
    const total = frames.length;
    imagesRef.current = new Array(total).fill(null);

    const stride = getAdaptiveStride();
    const targetIndices: number[] = [];
    for (let i = 0; i < total; i += stride) {
      targetIndices.push(i);
    }
    if (targetIndices[targetIndices.length - 1] !== total - 1) {
      targetIndices.push(total - 1);
    }

    // Phase 1: ~20 evenly spaced keyframes so user can start fast on slow networks
    const keyframeCount = Math.min(20, targetIndices.length);
    const keyframeSet = new Set<number>();
    for (let k = 0; k < keyframeCount; k++) {
      const pos = Math.round(
        (k / Math.max(1, keyframeCount - 1)) * (targetIndices.length - 1)
      );
      keyframeSet.add(targetIndices[pos]);
    }

    const phase1 = Array.from(keyframeSet);
    const phase2 = targetIndices.filter((idx) => !keyframeSet.has(idx));

    let phase1Done = 0;
    let isReadySent = false;

    const loadSingle = (index: number): Promise<void> =>
      new Promise((resolve) => {
        if (cancelled) {
          resolve();
          return;
        }
        const img = new window.Image();
        img.decoding = "async";

        const finish = () => {
          if (cancelled) {
            resolve();
            return;
          }
          imagesRef.current[index] = img;
          if (index === 0 || index === currentFrameRef.current) {
            drawFrame(currentFrameRef.current, true);
          }
          resolve();
        };

        img.onload = () => {
          if (typeof img.decode === "function") {
            img.decode().then(finish).catch(finish);
          } else {
            finish();
          }
        };
        img.onerror = finish;
        img.src = frames[index];
      });

    const runPool = async (
      indices: number[],
      concurrency: number,
      onEach?: () => void
    ) => {
      let cursor = 0;
      const worker = async () => {
        while (!cancelled && cursor < indices.length) {
          const idx = indices[cursor++];
          await loadSingle(idx);
          if (!cancelled && onEach) onEach();
        }
      };
      await Promise.all(
        Array.from({ length: Math.min(concurrency, indices.length) }, worker)
      );
    };

    (async () => {
      // Load frame 0 first for instant first paint
      if (phase1.includes(0)) {
        await loadSingle(0);
        phase1Done += 1;
        if (!cancelled) {
          onLoadProgress(
            Math.round((phase1Done / phase1.length) * 100),
            phase1Done >= phase1.length
          );
        }
      }

      const restPhase1 = phase1.filter((i) => i !== 0);
      await runPool(restPhase1, 6, () => {
        phase1Done += 1;
        const pct = Math.round((phase1Done / phase1.length) * 100);
        if (!isReadySent && phase1Done >= phase1.length) {
          isReadySent = true;
          onLoadProgress(100, true);
        } else if (!isReadySent) {
          onLoadProgress(pct, false);
        }
      });

      if (!cancelled && !isReadySent) {
        isReadySent = true;
        onLoadProgress(100, true);
      }

      // Stream remaining frames gently in the background
      if (!cancelled && phase2.length > 0) {
        await runPool(phase2, 4);
      }
    })();

    return () => {
      cancelled = true;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [frames, drawFrame, onLoadProgress]);

  // Coalesce redraws via requestAnimationFrame when progress changes
  useMotionValueEvent(progress, "change", (latest) => {
    if (frames.length === 0) return;
    const clamped = Math.max(0, Math.min(1, latest));
    const idx = reducedMotion
      ? frames.length - 1
      : Math.round(clamped * (frames.length - 1));
    currentFrameRef.current = idx;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = requestAnimationFrame(() => {
      drawFrame(idx);
      rafRef.current = null;
    });
  });

  // Redraw on viewport resize
  useEffect(() => {
    const onResize = () => drawFrame(currentFrameRef.current, true);
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, [drawFrame]);

  return (
    <canvas
      ref={canvasRef}
      className="block h-full w-full"
      aria-label="Wedding invitation visual sequence"
    />
  );
}
