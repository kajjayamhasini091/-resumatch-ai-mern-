import React from "react";

interface RadialScoreProps {
  score: number;
  max?: number;
  label: string;
  sublabel?: string;
  size?: number;
}

export const RadialScore: React.FC<RadialScoreProps> = ({
  score,
  max = 100,
  label,
  sublabel,
  size = 132,
}) => {
  const pct = Math.max(0, Math.min(100, (score / max) * 100));
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  const color =
    pct >= 78 ? "#10b981" : pct >= 55 ? "#f59e0b" : "#f43f5e";
  const textTint =
    pct >= 78 ? "text-emerald-600" : pct >= 55 ? "text-amber-600" : "text-rose-600";

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#e2e8f0"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`font-display text-2xl font-extrabold ${textTint}`}>
            {Math.round(score)}
            {max === 100 ? "" : `/${max}`}
          </span>
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            {max === 100 ? "out of 100" : "score"}
          </span>
        </div>
      </div>
      <div className="mt-2 text-center">
        <div className="text-sm font-semibold text-slate-800">{label}</div>
        {sublabel && <div className="text-xs text-slate-500">{sublabel}</div>}
      </div>
    </div>
  );
};
