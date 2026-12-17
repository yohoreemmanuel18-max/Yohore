import React from 'react';

interface CircularGaugeProps {
  value: number;
  max?: number;
  label: string;
  unit: string;
  color: string;
  size?: number;
  strokeWidth?: number;
  compact?: boolean;
  morphKey?: number;
  subtitle?: string;
}

export const CircularGauge: React.FC<CircularGaugeProps> = ({
  value,
  max = 100,
  label,
  unit,
  color,
  size = 104,
  strokeWidth = 7,
  compact = false,
  morphKey = 0,
  subtitle,
}) => {
  const effectiveSize = compact ? Math.round(size * 0.9) : size;
  const radius = (effectiveSize - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(max, value));
  const progress = clamped / max;
  const dashOffset = circumference * (1 - progress);

  return (
    <div
      key={morphKey}
      className={`flex flex-col items-center justify-center transition-transform duration-500 ${
        morphKey > 0 ? 'animate-gauge-morph' : ''
      }`}
    >
      <div
        className="relative flex items-center justify-center"
        style={{ width: effectiveSize, height: effectiveSize }}
      >
        <svg
          width={effectiveSize}
          height={effectiveSize}
          className="-rotate-90 overflow-visible"
          aria-hidden="true"
        >
          <circle
            cx={effectiveSize / 2}
            cy={effectiveSize / 2}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.07)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={effectiveSize / 2}
            cy={effectiveSize / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{
              filter: `drop-shadow(0 0 8px ${color}80)`,
              transition: 'stroke-dashoffset 550ms cubic-bezier(0.16, 1, 0.3, 1), stroke 500ms ease',
            }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <div className="flex items-baseline gap-0.5">
            <span
              className="font-mono font-bold tracking-tight text-white tabular-nums"
              style={{ fontSize: effectiveSize > 130 ? '2rem' : compact ? '1.15rem' : '1.3rem' }}
            >
              {Math.round(value)}
            </span>
            <span className="text-[11px] font-medium text-slate-400">{unit}</span>
          </div>
          {subtitle && (
            <span className="mt-0.5 text-[11px] font-medium text-slate-400">{subtitle}</span>
          )}
        </div>
      </div>

      <span className="mt-2 text-xs font-medium uppercase tracking-[0.14em] text-slate-300">
        {label}
      </span>
    </div>
  );
};
