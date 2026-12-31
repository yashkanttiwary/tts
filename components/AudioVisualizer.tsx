import React, { useEffect, useRef } from 'react';

interface AudioVisualizerProps {
  analyser: AnalyserNode | null;
  isGenerating: boolean;
  isDarkMode?: boolean;
}

const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
  analyser,
  isGenerating,
  isDarkMode = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let animationId: number | null = null;
    const barCount = 32;
    const peaks = new Float32Array(barCount);
    let dataArray: Uint8Array | null = analyser
      ? new Uint8Array(analyser.frequencyBinCount)
      : null;

    const drawFrame = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Subtle center telemetry guide line
      ctx.fillStyle = isDarkMode ? 'rgba(56, 189, 248, 0.14)' : 'rgba(15, 23, 42, 0.12)';
      ctx.fillRect(0, Math.floor(h / 2), w, 1);

      if (analyser && !dataArray) {
        dataArray = new Uint8Array(analyser.frequencyBinCount);
      }

      if (isGenerating && analyser && dataArray && !prefersReducedMotion) {
        analyser.getByteFrequencyData(dataArray);
      }

      const gap = 2.5;
      const barWidth = Math.max(2, (w - gap * (barCount - 1)) / barCount);

      for (let i = 0; i < barCount; i++) {
        let level = 0;

        if (isGenerating && analyser && dataArray && !prefersReducedMotion) {
          const idx = Math.min(dataArray.length - 1, Math.floor((i / barCount) * dataArray.length * 0.72));
          level = dataArray[idx] / 255;
        } else if (isGenerating && prefersReducedMotion) {
          level = i % 3 === 0 ? 0.45 : 0.25;
        }

        // Fast analog attack, smooth release
        if (level > peaks[i]) {
          peaks[i] = level;
        } else {
          peaks[i] = Math.max(0.06, peaks[i] * 0.87);
        }

        const barH = Math.max(3, Math.round(peaks[i] * (h - 6)));
        const x = Math.round(i * (barWidth + gap));
        const y = Math.round((h - barH) / 2);

        if (isGenerating) {
          if (peaks[i] > 0.78) {
            ctx.fillStyle = isDarkMode ? '#34d399' : '#059669'; // Emerald peak
          } else if (peaks[i] > 0.42) {
            ctx.fillStyle = isDarkMode ? '#22d3ee' : '#0284c7'; // Electric cyan / sky
          } else {
            ctx.fillStyle = isDarkMode ? '#3b82f6' : '#2563eb'; // Electric cobalt
          }
        } else {
          ctx.fillStyle = isDarkMode ? 'rgba(148, 163, 184, 0.28)' : 'rgba(100, 116, 139, 0.28)';
        }

        ctx.fillRect(x, y, barWidth, barH);
      }

      if (isGenerating && !document.hidden && !prefersReducedMotion) {
        animationId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    const handleVisibility = () => {
      if (document.hidden && animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
      } else if (!document.hidden && isGenerating && !prefersReducedMotion) {
        animationId = requestAnimationFrame(drawFrame);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (animationId !== null) cancelAnimationFrame(animationId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [analyser, isGenerating, isDarkMode]);

  return (
    <canvas
      ref={canvasRef}
      width={260}
      height={34}
      aria-hidden="true"
      className="w-full h-[34px] block rounded"
    />
  );
};

export default AudioVisualizer;
