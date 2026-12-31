import React, { useEffect, useRef } from 'react';

interface AudioVisualizerProps {
  analyser: AnalyserNode | null;
  isGenerating: boolean;
  isDarkMode?: boolean;
}

/**
 * Precision studio signal & segmented VU meter canvas.
 * Pauses animation when hidden or reduced-motion is preferred.
 */
const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
  analyser,
  isGenerating,
  isDarkMode = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const smoothedLevelRef = useRef<number>(0);
  const peakHoldRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let dataArray: Uint8Array<ArrayBuffer> | null = null;
    if (analyser) {
      analyser.fftSize = 128;
      dataArray = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    }

    const syncSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(120, Math.floor(rect.width));
      const h = Math.max(40, Math.floor(rect.height));
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { width: w, height: h };
    };

    const drawStaticOrFrame = () => {
      if (document.hidden && isGenerating) {
        animationRef.current = requestAnimationFrame(drawStaticOrFrame);
        return;
      }

      const { width, height } = syncSize();
      ctx.clearRect(0, 0, width, height);

      const barCount = Math.min(36, Math.max(18, Math.floor(width / 10)));
      const gap = 3;
      const barWidth = (width - gap * (barCount - 1)) / barCount;
      const cy = height / 2;

      const tickColor = isDarkMode ? 'rgba(161, 161, 170, 0.22)' : 'rgba(82, 82, 91, 0.18)';
      const activeColor = isDarkMode ? '#f97316' : '#ea580c';
      const peakColor = isDarkMode ? '#fbbf24' : '#d97706';

      // Baseline reference rule
      ctx.strokeStyle = tickColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(width, cy);
      ctx.stroke();

      let energy = 0;
      if (isGenerating && analyser && dataArray) {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        energy = sum / (dataArray.length * 255);
      }

      // Smooth analog ballistics (fast attack, gentle release)
      if (energy > smoothedLevelRef.current) {
        smoothedLevelRef.current = smoothedLevelRef.current * 0.4 + energy * 0.6;
      } else {
        smoothedLevelRef.current = smoothedLevelRef.current * 0.86 + energy * 0.14;
      }
      if (smoothedLevelRef.current > peakHoldRef.current) {
        peakHoldRef.current = smoothedLevelRef.current;
      } else {
        peakHoldRef.current = Math.max(0, peakHoldRef.current - 0.008);
      }

      for (let i = 0; i < barCount; i++) {
        const x = i * (barWidth + gap);
        let mag = 0;

        if (isGenerating && analyser && dataArray && !prefersReducedMotion) {
          const binIdx = Math.min(
            dataArray.length - 1,
            Math.floor((i / barCount) * (dataArray.length * 0.65))
          );
          mag = Math.max(0.08, (dataArray[binIdx] / 255) * 0.92);
        } else if (isGenerating) {
          // Subtle steady pulse bar when motion is reduced or analyser idle
          mag = 0.25;
        }

        const maxHalf = (height - 10) / 2;
        const barH = Math.max(2, mag * maxHalf * 2);
        const y = cy - barH / 2;

        ctx.fillStyle = isGenerating ? (mag > 0.72 ? peakColor : activeColor) : tickColor;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barH, 1.5);
        ctx.fill();
      }

      if (isGenerating && !prefersReducedMotion) {
        animationRef.current = requestAnimationFrame(drawStaticOrFrame);
      }
    };

    drawStaticOrFrame();

    const handleResize = () => drawStaticOrFrame();
    const handleVisibility = () => {
      if (!document.hidden && isGenerating) {
        cancelAnimationFrame(animationRef.current);
        drawStaticOrFrame();
      }
    };

    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [analyser, isGenerating, isDarkMode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="w-full h-11 block"
      style={{ width: '100%', height: '44px' }}
    />
  );
};

export default AudioVisualizer;
