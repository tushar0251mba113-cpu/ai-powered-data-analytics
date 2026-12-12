import { useState } from 'react';
import type {
  AlgorithmRecommendation,
  ColumnProfile,
  DatasetProfile,
} from '../types/analytics';

export function ColumnTypeBreakdownBar({
  breakdown,
  totalColumns,
}: {
  breakdown: DatasetProfile['typeBreakdown'];
  totalColumns: number;
}) {
  const segments = [
    { key: 'numeric', label: 'Numeric', count: breakdown.numeric, color: '#1d4ed8' },
    { key: 'categorical', label: 'Categorical', count: breakdown.categorical, color: '#0f766e' },
    { key: 'date', label: 'Date', count: breakdown.date, color: '#b45309' },
    { key: 'boolean', label: 'Boolean', count: breakdown.boolean, color: '#4338ca' },
    { key: 'identifier', label: 'Identifier', count: breakdown.identifier, color: '#64748b' },
    { key: 'text', label: 'Text', count: breakdown.text, color: '#475569' },
    { key: 'empty', label: 'Empty', count: breakdown.empty, color: '#dc2626' },
  ].filter((s) => s.count > 0);

  if (totalColumns === 0) return null;

  return (
    <div>
      <div className="h-2.5 w-full overflow-hidden rounded bg-slate-100 flex">
        {segments.map((seg) => (
          <div
            key={seg.key}
            style={{
              width: `${(seg.count / totalColumns) * 100}%`,
              backgroundColor: seg.color,
            }}
            title={`${seg.label}: ${seg.count} column(s)`}
          />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600">
        {segments.map((seg) => (
          <div key={seg.key} className="flex items-center gap-2">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs shrink-0"
              style={{ backgroundColor: seg.color }}
              aria-hidden="true"
            />
            <span>{seg.label}</span>
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {seg.count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MissingValuesChart({ columns }: { columns: ColumnProfile[] }) {
  const sorted = [...columns]
    .sort((a, b) => b.missingPercent - a.missingPercent)
    .slice(0, 10);

  const hasAnyMissing = sorted.some((c) => c.missingCount > 0);

  if (!hasAnyMissing) {
    return (
      <div className="py-6 text-sm text-slate-600">
        No missing values detected across any of the {columns.length} columns.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {sorted.map((col) => {
        const pct = col.missingPercent;
        const barColor =
          pct >= 30 ? 'bg-red-600' : pct >= 10 ? 'bg-amber-600' : 'bg-blue-700';
        return (
          <div key={col.name} className="grid grid-cols-12 items-center gap-3 text-xs">
            <div
              className="col-span-4 truncate font-medium text-slate-700"
              title={col.name}
            >
              {col.name}
            </div>
            <div className="col-span-6 h-2 rounded bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded ${barColor}`}
                style={{ width: `${Math.max(pct > 0 ? 2 : 0, pct)}%` }}
              />
            </div>
            <div className="col-span-2 text-right font-mono tabular-nums text-slate-700">
              {pct.toFixed(1)}%
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ColumnDistributionChart({ column }: { column: ColumnProfile }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (column.numericStats && column.numericStats.histogram.length > 0) {
    const bins = column.numericStats.histogram;
    const maxCount = Math.max(...bins.map((b) => b.count), 1);

    return (
      <div>
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold text-slate-700">
            Numeric Value Distribution (Histogram)
          </h4>
          {hoveredIdx !== null && bins[hoveredIdx] ? (
            <span className="text-xs font-mono tabular-nums text-blue-700">
              Range {bins[hoveredIdx].label}: {bins[hoveredIdx].count} rows
            </span>
          ) : (
            <span className="text-xs text-slate-500">
              Hover a bar for bin count
            </span>
          )}
        </div>
        <svg
          viewBox="0 0 560 190"
          className="w-full h-48 overflow-visible"
          role="img"
          aria-label={`Histogram for ${column.name}`}
        >
          {/* Baseline & horizontal grid */}
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = 150 - t * 125;
            return (
              <g key={t}>
                <line
                  x1={38}
                  y1={y}
                  x2={548}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeWidth={1}
                />
                <text
                  x={32}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#64748b"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {Math.round(maxCount * t)}
                </text>
              </g>
            );
          })}

          {bins.map((bin, idx) => {
            const slotWidth = 500 / bins.length;
            const barWidth = Math.max(8, slotWidth - 6);
            const x = 44 + idx * slotWidth + (slotWidth - barWidth) / 2;
            const barHeight = (bin.count / maxCount) * 125;
            const y = 150 - barHeight;
            const isActive = hoveredIdx === idx;
            return (
              <g
                key={`${bin.label}-${idx}`}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={Math.max(barHeight, bin.count > 0 ? 2 : 0)}
                  rx={2}
                  fill={isActive ? '#1e40af' : '#2563eb'}
                />
                <text
                  x={x + barWidth / 2}
                  y={168}
                  textAnchor="middle"
                  fontSize="9.5"
                  fill="#475569"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {bins.length <= 7 || idx % 2 === 0 ? bin.label : ''}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  if (column.dateStats && column.dateStats.timelineBins.length > 0) {
    const bins = column.dateStats.timelineBins;
    const maxCount = Math.max(...bins.map((b) => b.count), 1);

    return (
      <div>
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold text-slate-700">
            Timeline Record Volume
          </h4>
          {hoveredIdx !== null && bins[hoveredIdx] ? (
            <span className="text-xs font-mono tabular-nums text-amber-700">
              {bins[hoveredIdx].label}: {bins[hoveredIdx].count} records
            </span>
          ) : (
            <span className="text-xs text-slate-500">
              {column.dateStats.earliest} to {column.dateStats.latest}
            </span>
          )}
        </div>
        <svg
          viewBox="0 0 560 190"
          className="w-full h-48 overflow-visible"
          role="img"
          aria-label={`Timeline distribution for ${column.name}`}
        >
          {[0, 0.5, 1].map((t) => {
            const y = 150 - t * 125;
            return (
              <g key={t}>
                <line x1={38} y1={y} x2={548} y2={y} stroke="#e2e8f0" strokeWidth={1} />
                <text
                  x={32}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#64748b"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {Math.round(maxCount * t)}
                </text>
              </g>
            );
          })}
          {bins.map((bin, idx) => {
            const slotWidth = 500 / bins.length;
            const barWidth = Math.max(8, slotWidth - 6);
            const x = 44 + idx * slotWidth + (slotWidth - barWidth) / 2;
            const barHeight = (bin.count / maxCount) * 125;
            const y = 150 - barHeight;
            return (
              <g
                key={`${bin.label}-${idx}`}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={Math.max(barHeight, bin.count > 0 ? 2 : 0)}
                  rx={2}
                  fill={hoveredIdx === idx ? '#92400e' : '#d97706'}
                />
                <text
                  x={x + barWidth / 2}
                  y={168}
                  textAnchor="middle"
                  fontSize="9.5"
                  fill="#475569"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {bins.length <= 6 || idx === 0 || idx === bins.length - 1 || idx % 2 === 0
                    ? bin.label
                    : ''}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  if (column.topFrequencies && column.topFrequencies.length > 0) {
    const items = column.topFrequencies.slice(0, 8);
    const maxCount = Math.max(...items.map((i) => i.count), 1);

    return (
      <div>
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold text-slate-700">
            Top Category Frequency Distribution
          </h4>
          <span className="text-xs text-slate-500">
            Showing top {items.length} of {column.uniqueCount} unique
          </span>
        </div>
        <div className="space-y-2.5">
          {items.map((item) => (
            <div key={item.value} className="grid grid-cols-12 items-center gap-3 text-xs">
              <div className="col-span-4 truncate text-slate-700 font-medium" title={item.value}>
                {item.value}
              </div>
              <div className="col-span-6 h-2.5 rounded bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded bg-teal-700"
                  style={{ width: `${(item.count / maxCount) * 100}%` }}
                />
              </div>
              <div className="col-span-2 text-right font-mono tabular-nums text-slate-700">
                {item.count} ({item.percent.toFixed(0)}%)
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="py-6 text-xs text-slate-500">
      Distribution chart unavailable for high-cardinality identifier or empty column.
    </div>
  );
}

export function AlgorithmSuitabilityChart({
  recommendations,
}: {
  recommendations: AlgorithmRecommendation[];
}) {
  if (recommendations.length === 0) return null;

  return (
    <div className="space-y-3">
      {recommendations.map((rec) => {
        const barColor =
          rec.suitabilityScore >= 80
            ? 'bg-blue-700'
            : rec.suitabilityScore >= 60
              ? 'bg-teal-700'
              : 'bg-slate-500';
        return (
          <div key={`${rec.rank}-${rec.algorithmName}`} className="grid grid-cols-12 items-center gap-3 text-xs">
            <div className="col-span-5 sm:col-span-4 truncate font-medium text-slate-800" title={rec.algorithmName}>
              <span className="font-mono tabular-nums text-slate-400 mr-2">
                {String(rec.rank).padStart(2, '0')}.
              </span>
              {rec.algorithmName}
            </div>
            <div className="col-span-5 sm:col-span-6 h-2.5 rounded bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded ${barColor}`}
                style={{ width: `${rec.suitabilityScore}%` }}
              />
            </div>
            <div className="col-span-2 text-right font-mono tabular-nums font-semibold text-slate-900">
              {rec.suitabilityScore}/100
            </div>
          </div>
        );
      })}
    </div>
  );
}
