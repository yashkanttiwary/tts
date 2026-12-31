import React, { useEffect, useRef } from 'react';

interface TapeDeckVisualizerProps {
  analyser: AnalyserNode | null;
  isActive: boolean;
  isRecording?: boolean;
  isDarkMode?: boolean;
  progress?: number;
  compact?: boolean;
}

/**
 * Crisp HTML5 Canvas studio tape reel & precision VU level meter styled for
 * modern Apple Pro aluminum/obsidian hardware.
 */
const TapeDeckVisualizer: React.FC<TapeDeckVisualizerProps> = ({
  analyser,
  isActive,
  isRecording = false,
  isDarkMode = true,
  progress = 0,
  compact = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const cssWidth = compact ? 156 : 212;
    const cssHeight = compact ? 42 : 46;
    const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);

    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let animationId: number | null = null;
    let reelAngle = 0;
    let reelSpeed = isActive ? 0.045 : 0;
    let needleValue = 0;
    let peakHold = 0;
    let dataArray: Uint8Array | null = analyser
      ? new Uint8Array(analyser.frequencyBinCount)
      : null;

    const accentColor = isRecording
      ? isDarkMode
        ? '#FF453A'
        : '#D93025'
      : isDarkMode
      ? '#0A84FF'
      : '#0071E3';

    const drawReel = (cx: number, cy: number, r: number, angle: number, pct: number) => {
      const packRatio = 0.56 + 0.34 * (1 - Math.max(0, Math.min(100, pct)) / 100);
      const packRadius = r * packRatio;

      // Machined recess ring
      ctx.beginPath();
      ctx.arc(cx, cy, r + 1.5, 0, Math.PI * 2);
      ctx.fillStyle = isDarkMode ? '#09090B' : '#E5E5EA';
      ctx.fill();

      // Magnetic tape pack beneath aluminum flange
      ctx.beginPath();
      ctx.arc(cx, cy, packRadius, 0, Math.PI * 2);
      ctx.fillStyle = isDarkMode ? '#1F2937' : '#2C2C32';
      ctx.fill();

      // Outer anodized ring
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = isActive
        ? accentColor
        : isDarkMode
        ? '#3F3F46'
        : '#C7C7CC';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      const innerGrad = ctx.createLinearGradient(-r, -r, r, r);
      if (isDarkMode) {
        innerGrad.addColorStop(0, '#52525B');
        innerGrad.addColorStop(0.5, '#27272A');
        innerGrad.addColorStop(1, '#3F3F46');
      } else {
        innerGrad.addColorStop(0, '#FFFFFF');
        innerGrad.addColorStop(0.5, '#E5E5EA');
        innerGrad.addColorStop(1, '#F2F2F7');
      }

      ctx.fillStyle = innerGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r - 1.2, 0, Math.PI * 2);
      for (let i = 0; i < 3; i++) {
        const a0 = (i * Math.PI * 2) / 3 - 0.38;
        const a1 = (i * Math.PI * 2) / 3 + 0.38;
        const rIn = r * 0.36;
        const rOut = r * 0.78;
        ctx.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
        ctx.arc(0, 0, rOut, a0, a1);
        ctx.arc(0, 0, rIn, a1, a0, true);
        ctx.closePath();
      }
      ctx.fill('evenodd');

      // Spindle cap
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
      ctx.fillStyle = isActive
        ? accentColor
        : isDarkMode
        ? '#71717A'
        : '#636366';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.08, 0, Math.PI * 2);
      ctx.fillStyle = isDarkMode ? '#141417' : '#FFFFFF';
      ctx.fill();

      ctx.restore();
    };

    const drawVuMeter = (x: number, y: number, w: number, h: number, level: number, peak: number) => {
      const r = 8;
      // Meter housing glass
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fillStyle = isDarkMode
        ? isActive
          ? isRecording
            ? '#231214'
            : '#0F1A2B'
          : '#0E0E11'
        : isActive
        ? isRecording
          ? '#FEF2F2'
          : '#EEF5FF'
        : '#F2F2F7';
      ctx.fill();
      ctx.strokeStyle = isActive
        ? isRecording
          ? isDarkMode
            ? 'rgba(255,69,58,0.45)'
            : 'rgba(217,48,37,0.35)'
          : isDarkMode
          ? 'rgba(10,132,255,0.45)'
          : 'rgba(0,113,227,0.35)'
        : isDarkMode
        ? '#2E2E35'
        : '#D1D1D6';
      ctx.lineWidth = 1;
      ctx.stroke();

      const pivotX = x + w * 0.5;
      const pivotY = y + h + 18;
      const arcRadius = h + 8;
      const startA = -Math.PI * 0.72;
      const endA = -Math.PI * 0.28;
      const zeroPoint = startA + (endA - startA) * 0.74;

      // Safe scale
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, arcRadius, startA, zeroPoint);
      ctx.strokeStyle = isDarkMode
        ? isActive
          ? 'rgba(89, 173, 255, 0.7)'
          : 'rgba(161, 161, 168, 0.3)'
        : isActive
        ? 'rgba(0, 113, 227, 0.65)'
        : 'rgba(92, 92, 96, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Overload zone
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, arcRadius, zeroPoint, endA);
      ctx.strokeStyle = isDarkMode
        ? isActive
          ? '#FF453A'
          : 'rgba(255, 69, 58, 0.35)'
        : isActive
        ? '#D93025'
        : 'rgba(217, 48, 37, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Scale ticks
      const tickCount = 7;
      for (let i = 0; i <= tickCount; i++) {
        const t = i / tickCount;
        const a = startA + (endA - startA) * t;
        const innerR = arcRadius - (i % 2 === 0 ? 5 : 3);
        ctx.beginPath();
        ctx.moveTo(pivotX + Math.cos(a) * innerR, pivotY + Math.sin(a) * innerR);
        ctx.lineTo(pivotX + Math.cos(a) * arcRadius, pivotY + Math.sin(a) * arcRadius);
        ctx.strokeStyle =
          t >= 0.74
            ? isDarkMode
              ? 'rgba(255, 69, 58, 0.85)'
              : 'rgba(217, 48, 37, 0.85)'
            : isDarkMode
            ? isActive
              ? 'rgba(245, 245, 247, 0.6)'
              : 'rgba(161, 161, 168, 0.3)'
            : 'rgba(29, 29, 31, 0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      if (isActive && peak > 0.05) {
        const pa = startA + (endA - startA) * Math.min(1, peak);
        ctx.beginPath();
        ctx.arc(pivotX + Math.cos(pa) * (arcRadius + 1), pivotY + Math.sin(pa) * (arcRadius + 1), 2, 0, Math.PI * 2);
        ctx.fillStyle = peak > 0.74 ? (isDarkMode ? '#FF453A' : '#D93025') : accentColor;
        ctx.fill();
      }

      ctx.font = '600 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = isActive
        ? accentColor
        : isDarkMode
        ? 'rgba(161, 161, 168, 0.55)'
        : 'rgba(92, 92, 96, 0.6)';
      ctx.fillText(isRecording ? 'REC' : 'VU', x + w / 2, y + h - 5);

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x + 1, y + 1, w - 2, h - 2, r - 1);
      ctx.clip();

      const needleAngle = startA + (endA - startA) * Math.max(0.03, Math.min(1, level));
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(
        pivotX + Math.cos(needleAngle) * (arcRadius + 4),
        pivotY + Math.sin(needleAngle) * (arcRadius + 4)
      );
      ctx.strokeStyle = isActive
        ? accentColor
        : isDarkMode
        ? '#71717A'
        : '#636366';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, cssWidth, cssHeight);

      let targetLevel = 0;
      if (isActive && !prefersReducedMotion) {
        if (analyser) {
          if (!dataArray) {
            dataArray = new Uint8Array(analyser.frequencyBinCount);
          }
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          const bins = Math.min(dataArray.length, 48);
          for (let i = 0; i < bins; i++) {
            sum += dataArray[i];
          }
          targetLevel = Math.min(1, (sum / (bins * 255)) * 2.15);
        } else {
          const t = performance.now() / 1000;
          targetLevel = 0.24 + 0.18 * Math.sin(t * 3.1) + 0.08 * Math.sin(t * 7.4);
        }
      } else if (isActive && prefersReducedMotion) {
        targetLevel = 0.42;
      }

      if (targetLevel > needleValue) {
        needleValue += (targetLevel - needleValue) * 0.42;
      } else {
        needleValue += (targetLevel - needleValue) * 0.14;
      }
      if (needleValue > peakHold) {
        peakHold = needleValue;
      } else {
        peakHold = Math.max(0, peakHold - 0.008);
      }

      const targetSpeed = isActive && !prefersReducedMotion ? 0.052 : 0;
      reelSpeed += (targetSpeed - reelSpeed) * 0.08;
      reelAngle = (reelAngle + reelSpeed) % (Math.PI * 2);

      const reelRadius = compact ? 16 : 18;
      const reelCenterY = cssHeight / 2;
      const reelCenterX = reelRadius + 3;

      drawReel(reelCenterX, reelCenterY, reelRadius, reelAngle, progressRef.current);

      const meterX = reelCenterX + reelRadius + 12;
      const meterW = cssWidth - meterX - 2;
      const meterH = compact ? 32 : 34;
      const meterY = Math.round((cssHeight - meterH) / 2);

      drawVuMeter(meterX, meterY, meterW, meterH, needleValue, peakHold);

      const shouldKeepAnimating =
        !document.hidden && !prefersReducedMotion && (isActive || reelSpeed > 0.002 || needleValue > 0.01);

      if (shouldKeepAnimating) {
        animationId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    const handleVisibility = () => {
      if (document.hidden && animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
      } else if (!document.hidden && isActive && !prefersReducedMotion && animationId === null) {
        animationId = requestAnimationFrame(drawFrame);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (animationId !== null) cancelAnimationFrame(animationId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [analyser, isActive, isRecording, isDarkMode, compact]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={compact ? 'w-[156px] h-[42px] block shrink-0' : 'w-[212px] h-[46px] block shrink-0'}
    />
  );
};

export default TapeDeckVisualizer;
