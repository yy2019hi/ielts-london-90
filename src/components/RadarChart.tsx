import type { DomainMetric } from '../engine/bandEstimator';
import type { SkillDomain } from '../types/ielts';

interface RadarChartProps {
  domains: Record<SkillDomain, DomainMetric>;
}

const AXES: { key: SkillDomain; angleDeg: number; color: string }[] = [
  { key: 'vocab', angleDeg: -90, color: '#3B82F6' },
  { key: 'colloc', angleDeg: 0, color: '#F59E0B' },
  { key: 'listening', angleDeg: 90, color: '#10B981' },
  { key: 'grammar', angleDeg: 180, color: '#8B5CF6' },
];

export function RadarChart({ domains }: RadarChartProps) {
  const cx = 130;
  const cy = 115;
  const maxR = 72;

  const toPoint = (angleDeg: number, ratio: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + Math.cos(rad) * maxR * ratio,
      y: cy + Math.sin(rad) * maxR * ratio,
    };
  };

  const rings = [0.33, 0.66, 1];
  const dataPoints = AXES.map((axis) => {
    const score = domains[axis.key].score;
    return toPoint(axis.angleDeg, Math.max(0.18, score / 100));
  });

  const polygonStr = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 260 230" className="w-full max-w-[260px] overflow-visible">
        {/* Background concentric diamonds */}
        {rings.map((r) => {
          const pts = AXES.map((a) => toPoint(a.angleDeg, r))
            .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
            .join(' ');
          return (
            <polygon
              key={r}
              points={pts}
              fill={r === 1 ? '#F8FAFC' : 'none'}
              stroke="#E2E8F0"
              strokeWidth="1"
            />
          );
        })}

        {/* Axis lines */}
        {AXES.map((axis) => {
          const end = toPoint(axis.angleDeg, 1);
          return (
            <line
              key={axis.key}
              x1={cx}
              y1={cy}
              x2={end.x}
              y2={end.y}
              stroke="#E2E8F0"
              strokeWidth="1"
            />
          );
        })}

        {/* Band 7.5 target dashed ring (~72%) */}
        <polygon
          points={AXES.map((a) => toPoint(a.angleDeg, 0.72))
            .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
            .join(' ')}
          fill="none"
          stroke="#93C5FD"
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />

        {/* Player skill polygon */}
        <polygon
          points={polygonStr}
          fill="rgba(37, 99, 235, 0.16)"
          stroke="#1E3A8A"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Vertices */}
        {AXES.map((axis, idx) => (
          <circle
            key={axis.key}
            cx={dataPoints[idx].x}
            cy={dataPoints[idx].y}
            r="4.5"
            fill={axis.color}
            stroke="#FFFFFF"
            strokeWidth="2"
          />
        ))}

        {/* Labels */}
        {AXES.map((axis) => {
          const metric = domains[axis.key];
          const labelPos = toPoint(axis.angleDeg, 1.34);
          return (
            <g key={`label-${axis.key}`}>
              <text
                x={labelPos.x}
                y={labelPos.y - 4}
                textAnchor="middle"
                className="fill-ink text-[11px] font-semibold"
              >
                {metric.shortLabel}
              </text>
              <text
                x={labelPos.x}
                y={labelPos.y + 10}
                textAnchor="middle"
                className="fill-london text-[10px] font-bold"
              >
                {metric.band.toFixed(1)}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="text-[11px] text-muted mt-1">虚线框为 Band 7.5 目标基线</p>
    </div>
  );
}
