import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  FileSpreadsheet,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import type { ColumnProfile, DatasetProfile } from '../types/analytics';
import {
  ColumnDistributionChart,
  ColumnTypeBreakdownBar,
  MissingValuesChart,
} from './Charts';

interface ProfileDashboardProps {
  profile: DatasetProfile;
  onSelectSheet: (sheetName: string) => void;
  onAnalyzeDataset: () => void;
  onResetUpload: () => void;
  isAnalyzing: boolean;
  hasAnalysis: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatNum(val: number): string {
  if (Math.abs(val) >= 1_000_000) return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
  if (Number.isInteger(val)) return val.toLocaleString();
  return val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 3 });
}

export function ProfileDashboard({
  profile,
  onSelectSheet,
  onAnalyzeDataset,
  onResetUpload,
  isAnalyzing,
  hasAnalysis,
}: ProfileDashboardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [selectedColumnName, setSelectedColumnName] = useState<string>(
    profile.columns[0]?.name ?? ''
  );

  const filteredColumns = useMemo(() => {
    return profile.columns.filter((col) => {
      const matchesType = typeFilter === 'all' || col.inferredType === typeFilter;
      const matchesQuery =
        searchQuery.trim() === '' ||
        col.name.toLowerCase().includes(searchQuery.trim().toLowerCase());
      return matchesType && matchesQuery;
    });
  }, [profile.columns, searchQuery, typeFilter]);

  const activeColumn: ColumnProfile | undefined = useMemo(() => {
    return (
      profile.columns.find((c) => c.name === selectedColumnName) ??
      filteredColumns[0] ??
      profile.columns[0]
    );
  }, [profile.columns, filteredColumns, selectedColumnName]);

  const totalOutliers = useMemo(
    () =>
      profile.columns.reduce(
        (acc, c) => acc + (c.numericStats?.outlierCount ?? 0),
        0
      ),
    [profile.columns]
  );

  return (
    <div className="space-y-8">
      {/* Workspace Action Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 no-print">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-medium text-slate-700 uppercase">
              {profile.fileFormat}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {formatBytes(profile.fileSizeBytes)}
            </span>
            <span aria-hidden="true">·</span>
            <span>Worksheet: {profile.selectedSheet}</span>
          </div>
          <h2 className="mt-1 text-lg font-bold text-slate-900 truncate">
            {profile.fileName}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {profile.sheetNames.length > 1 && (
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
              <FileSpreadsheet className="h-4 w-4 text-slate-500" />
              <span>Worksheet:</span>
              <select
                value={profile.selectedSheet}
                onChange={(e) => onSelectSheet(e.target.value)}
                disabled={isAnalyzing}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                {profile.sheetNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          )}

          <button
            type="button"
            onClick={onResetUpload}
            disabled={isAnalyzing}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Upload Another Dataset
          </button>

          <button
            type="button"
            onClick={onAnalyzeDataset}
            disabled={isAnalyzing}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isAnalyzing
              ? 'Analyzing with Gemini...'
              : hasAnalysis
                ? 'Re-Analyze Dataset'
                : 'Analyze Dataset'}
          </button>
        </div>
      </div>

      {/* Section 1: Dataset Overview */}
      <section id="overview-quality" className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Dataset Overview</h2>
          <p className="mt-1 text-sm text-slate-600">
            Deterministic structural profile computed across all rows and columns.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Total Rows</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {profile.rowCount.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              {profile.completeRowCount.toLocaleString()} complete rows
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Total Columns</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {profile.columnCount}
            </p>
            <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              {profile.typeBreakdown.numeric} numeric · {profile.typeBreakdown.categorical} cat
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Data Completeness</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {profile.completenessPercent.toFixed(1)}%
            </p>
            <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              {profile.totalMissingCells.toLocaleString()} missing cells
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Duplicate Rows</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {profile.duplicateRowCount.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              {profile.duplicateRowPercent.toFixed(1)}% of records
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 col-span-2 lg:col-span-1">
            <p className="text-xs font-medium text-slate-500">IQR Outliers</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {totalOutliers.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Across numeric features
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">
            Inferred Column Type Composition
          </h3>
          <ColumnTypeBreakdownBar
            breakdown={profile.typeBreakdown}
            totalColumns={profile.columnCount}
          />
        </div>
      </section>

      {/* Section 2: Data Quality Report */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Data Quality Report</h2>
          <p className="mt-1 text-sm text-slate-600">
            Missingness distribution, duplicate record check, and variance diagnostics.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Missing Values by Column (Top 10)
            </h3>
            <MissingValuesChart columns={profile.columns} />
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Quality Observations
            </h3>
            {profile.qualityIssues.length === 0 ? (
              <p className="text-sm text-emerald-700">
                Clean structural health: no duplicates, missing values, zero-variance fields, or extreme IQR outliers detected.
              </p>
            ) : (
              <ul className="space-y-3">
                {profile.qualityIssues.map((issue, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed"
                  >
                    <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                    <span>{issue}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Section 3: Column Analysis */}
      <section id="column-analysis" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Column Analysis</h2>
            <p className="mt-1 text-sm text-slate-600">
              Select any column row to inspect its distribution chart, quartiles, and unique values.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 no-print">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter columns..."
                className="rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['all', 'numeric', 'categorical', 'date'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors capitalize whitespace-nowrap shrink-0 cursor-pointer ${
                    typeFilter === t
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Column Table */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Column Name</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3 text-right">Missing</th>
                    <th className="py-3 px-3 text-right">Unique</th>
                    <th className="py-3 px-4 text-right">Key Metric</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredColumns.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        No columns match the current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredColumns.map((col) => {
                      const isSelected = activeColumn?.name === col.name;
                      let keyMetric = `${col.uniqueCount} distinct`;
                      if (col.numericStats) {
                        keyMetric = `μ ${formatNum(col.numericStats.mean)}`;
                      } else if (col.dateStats) {
                        keyMetric = `${col.dateStats.spanDays}d span`;
                      }
                      return (
                        <tr
                          key={col.name}
                          onClick={() => setSelectedColumnName(col.name)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-blue-50/70'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-2.5 px-4 font-medium text-slate-900 max-w-[180px] truncate" title={col.name}>
                            {col.name}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 capitalize">
                            {col.inferredType}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                            {col.missingCount} ({col.missingPercent.toFixed(1)}%)
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                            {col.uniqueCount}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                            {keyMetric}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Selected Column Inspector */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            {activeColumn ? (
              <>
                <div className="border-b border-slate-100 pb-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900 truncate">
                      {activeColumn.name}
                    </h3>
                    <span className="text-xs font-medium text-slate-500 capitalize shrink-0">
                      {activeColumn.typeDetail}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 font-mono tabular-nums">
                    <span>Non-missing: {activeColumn.nonMissingCount}</span>
                    <span>Missing: {activeColumn.missingCount} ({activeColumn.missingPercent}%)</span>
                    <span>Unique: {activeColumn.uniqueCount} ({activeColumn.uniquePercent}%)</span>
                  </div>
                </div>

                <ColumnDistributionChart column={activeColumn} />

                {activeColumn.numericStats && (
                  <div className="pt-2 border-t border-slate-100">
                    <h4 className="text-xs font-semibold text-slate-700 mb-3 flex items-center gap-1.5">
                      <ArrowUpDown className="h-3.5 w-3.5 text-slate-500" />
                      Numeric Summary & Outlier Bounds
                    </h4>
                    <div className="grid grid-cols-3 gap-3 text-xs">
                      <div>
                        <span className="text-slate-500 block">Min</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {formatNum(activeColumn.numericStats.min)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Median</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {formatNum(activeColumn.numericStats.median)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Max</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {formatNum(activeColumn.numericStats.max)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Mean</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {formatNum(activeColumn.numericStats.mean)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Std Dev</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {formatNum(activeColumn.numericStats.stdDev)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Q1 / Q3</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {formatNum(activeColumn.numericStats.q1)} / {formatNum(activeColumn.numericStats.q3)}
                        </span>
                      </div>
                    </div>
                    <p className="mt-3 text-xs text-slate-600 font-mono tabular-nums">
                      IQR Outliers: {activeColumn.numericStats.outlierCount} ({activeColumn.numericStats.outlierPercent}%)
                      {activeColumn.numericStats.outlierExamples.length > 0 &&
                        ` · e.g. ${activeColumn.numericStats.outlierExamples.join(', ')}`}
                    </p>
                  </div>
                )}

                {activeColumn.dateStats && (
                  <div className="pt-2 border-t border-slate-100 text-xs space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Earliest Date</span>
                      <span className="font-mono tabular-nums font-medium text-slate-900">
                        {activeColumn.dateStats.earliest}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Latest Date</span>
                      <span className="font-mono tabular-nums font-medium text-slate-900">
                        {activeColumn.dateStats.latest}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Span / Cadence</span>
                      <span className="font-mono tabular-nums font-medium text-slate-900">
                        {activeColumn.dateStats.spanDays} days · {activeColumn.dateStats.granularityHint}
                      </span>
                    </div>
                  </div>
                )}

                {activeColumn.qualityFlags.length > 0 && (
                  <div className="pt-2 border-t border-slate-100">
                    <h4 className="text-xs font-semibold text-slate-700 mb-1.5">
                      Column Flags
                    </h4>
                    <ul className="space-y-1 text-xs text-amber-800">
                      {activeColumn.qualityFlags.map((flag, i) => (
                        <li key={i}>· {flag}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeColumn.sampleValues.length > 0 && (
                  <div className="pt-2 border-t border-slate-100">
                    <h4 className="text-xs font-semibold text-slate-700 mb-1">
                      Sample Distinct Values (Local View)
                    </h4>
                    <p className="text-xs text-slate-600 font-mono break-words">
                      {activeColumn.sampleValues.join(' · ')}
                    </p>
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-slate-500">
                Select a column from the table to inspect details.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
