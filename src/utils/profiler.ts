import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type {
  ColumnProfile,
  DatasetProfile,
  DateStats,
  FrequencyEntry,
  HistogramBin,
  InferredColumnType,
  NumericStats,
  SanitizedColumnSummary,
  SanitizedDatasetPayload,
} from '../types/analytics';

export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

export interface ParsedWorkbook {
  fileName: string;
  fileSizeBytes: number;
  fileFormat: 'csv' | 'xlsx' | 'xls';
  sheetNames: string[];
  workbook?: XLSX.WorkBook;
  csvHeaders?: string[];
  csvRows?: Record<string, unknown>[];
}

const MISSING_TOKENS = new Set([
  '',
  'na',
  'n/a',
  'null',
  'nan',
  'none',
  'undefined',
  'nil',
]);

const PII_NAME_REGEX =
  /(email|e[-_]?mail|phone|mobile|cell|telephone|ssn|social[-_]?security|passport|national[-_]?id|address|street|dob|birth[-_]?date|first[-_]?name|last[-_]?name|full[-_]?name|customer[-_]?name|client[-_]?name|employee[-_]?name|patient[-_]?name|ip[-_]?address|credit[-_]?card|card[-_]?number|cvv|iban|password|secret|token)/i;

const EMAIL_VALUE_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_VALUE_REGEX = /^(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s.-]?\d{3,4}[\s.-]?\d{3,4}$/;
const SSN_VALUE_REGEX = /^\d{3}-\d{2}-\d{4}$/;

export function isMissingValue(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === 'number') return !Number.isFinite(val);
  if (val instanceof Date) return Number.isNaN(val.getTime());
  const str = String(val).trim();
  return MISSING_TOKENS.has(str.toLowerCase());
}

function normalizeHeaderList(rawHeaders: unknown[]): string[] {
  const seen = new Map<string, number>();
  return rawHeaders.map((h, idx) => {
    const base =
      h !== null && h !== undefined && String(h).trim() !== ''
        ? String(h).trim()
        : `Column_${idx + 1}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base} (${count + 1})`;
  });
}

function parseCleanNumber(val: unknown): number | null {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : null;
  }
  if (typeof val === 'boolean' || val instanceof Date) return null;
  const raw = String(val).trim();
  if (!raw) return null;

  // Avoid misclassifying date strings or phone numbers as numbers
  if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(raw)) return null;
  if (/^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/.test(raw)) return null;
  if ((raw.match(/-/g) || []).length > 1) return null;

  // Strip optional leading currency symbol and trailing %, plus thousands commas
  let cleaned = raw.replace(/^[$€£¥]\s*/, '').replace(/\s*%$/, '');
  // Validate format: optional +/-, digits with optional commas, optional decimal, optional scientific notation
  if (!/^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(cleaned)) {
    return null;
  }
  cleaned = cleaned.replace(/,/g, '');
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function parseDateValue(val: unknown): Date | null {
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? null : val;
  }
  if (typeof val === 'number' || typeof val === 'boolean') return null;
  const str = String(val).trim();
  if (str.length < 6 || str.length > 40) return null;

  // Must look date-like (contain -, /, or month name) so pure numbers aren't parsed as timestamps
  const looksLikeDate =
    /^\d{4}[-/]\d{1,2}[-/]\d{1,2}(?:[T\s]\d{1,2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)?$/.test(
      str
    ) ||
    /^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?$/.test(str) ||
    /^(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s,-]+\d{1,2}(?:,?\s+\d{4})?$/i.test(
      str
    ) ||
    /^\d{1,2}[-\s](?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[-\s,]\d{2,4}$/i.test(
      str
    ) ||
    /^\d{4}[-/]\d{2}$/.test(str);

  if (!looksLikeDate) return null;

  const normalized = /^\d{4}[-/]\d{2}$/.test(str) ? `${str}-01` : str;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return null;
  const year = parsed.getFullYear();
  if (year < 1900 || year > 2100) return null;
  return parsed;
}

function isBooleanToken(val: unknown): boolean {
  if (typeof val === 'boolean') return true;
  const s = String(val).trim().toLowerCase();
  return s === 'true' || s === 'false' || s === 'yes' || s === 'no';
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

function roundNum(val: number, decimals = 4): number {
  if (!Number.isFinite(val)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

function formatCompactRange(min: number, max: number): string {
  const fmt = (n: number) => {
    if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (Math.abs(n) >= 10_000) return `${(n / 1_000).toFixed(1)}k`;
    if (Number.isInteger(n)) return String(n);
    return n.toFixed(1);
  };
  return `${fmt(min)}–${fmt(max)}`;
}

function computeNumericStats(values: number[]): NumericStats {
  const sorted = [...values].sort((a, b) => a - b);
  const count = sorted.length;
  const min = sorted[0];
  const max = sorted[count - 1];

  let sum = 0;
  for (let i = 0; i < count; i++) {
    sum += sorted[i];
  }
  const mean = sum / count;

  const mid = Math.floor(count / 2);
  const median =
    count % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];

  let sqDiffSum = 0;
  for (let i = 0; i < count; i++) {
    const diff = sorted[i] - mean;
    sqDiffSum += diff * diff;
  }
  const stdDev = count > 1 ? Math.sqrt(sqDiffSum / (count - 1)) : 0;

  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;
  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;

  let outlierCount = 0;
  const outlierExamples: number[] = [];
  if (iqr > 0) {
    for (let i = 0; i < count; i++) {
      const v = sorted[i];
      if (v < lowerFence || v > upperFence) {
        outlierCount++;
        if (outlierExamples.length < 5) {
          outlierExamples.push(roundNum(v, 3));
        }
      }
    }
  }

  const binCount = min === max ? 1 : Math.min(10, Math.max(5, Math.ceil(Math.sqrt(count))));
  const histogram: HistogramBin[] = [];
  if (min === max) {
    histogram.push({
      label: String(roundNum(min, 2)),
      min: roundNum(min, 4),
      max: roundNum(max, 4),
      count,
    });
  } else {
    const width = (max - min) / binCount;
    for (let b = 0; b < binCount; b++) {
      const binMin = min + b * width;
      const binMax = b === binCount - 1 ? max : min + (b + 1) * width;
      histogram.push({
        label: formatCompactRange(binMin, binMax),
        min: roundNum(binMin, 4),
        max: roundNum(binMax, 4),
        count: 0,
      });
    }
    for (let i = 0; i < count; i++) {
      const v = sorted[i];
      let idx = Math.floor((v - min) / width);
      if (idx >= binCount) idx = binCount - 1;
      if (idx < 0) idx = 0;
      histogram[idx].count++;
    }
  }

  return {
    count,
    min: roundNum(min, 4),
    max: roundNum(max, 4),
    mean: roundNum(mean, 4),
    median: roundNum(median, 4),
    stdDev: roundNum(stdDev, 4),
    q1: roundNum(q1, 4),
    q3: roundNum(q3, 4),
    iqr: roundNum(iqr, 4),
    outlierCount,
    outlierPercent: roundNum((outlierCount / count) * 100, 2),
    lowerFence: roundNum(lowerFence, 4),
    upperFence: roundNum(upperFence, 4),
    outlierExamples,
    histogram,
  };
}

function computeDateStats(dates: Date[]): DateStats {
  const sorted = [...dates].sort((a, b) => a.getTime() - b.getTime());
  const count = sorted.length;
  const earliestDate = sorted[0];
  const latestDate = sorted[count - 1];
  const spanMs = latestDate.getTime() - earliestDate.getTime();
  const spanDays = Math.max(0, Math.round(spanMs / (1000 * 60 * 60 * 24)));

  let granularityHint = 'Single timestamp';
  if (spanDays > 0 && spanDays <= 45) granularityHint = 'Daily / short-window';
  else if (spanDays <= 365) granularityHint = 'Weekly / intra-year';
  else if (spanDays > 365) granularityHint = 'Multi-year';

  // Bucket into up to 10 timeline intervals
  const bucketMap = new Map<string, number>();
  const useMonths = spanDays > 90;
  for (let i = 0; i < count; i++) {
    const d = sorted[i];
    const key = useMonths
      ? `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
      : `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    bucketMap.set(key, (bucketMap.get(key) ?? 0) + 1);
  }

  const allEntries = Array.from(bucketMap.entries());
  let timelineBins: { label: string; count: number }[] = [];
  if (allEntries.length <= 12) {
    timelineBins = allEntries.map(([label, c]) => ({ label, count: c }));
  } else {
    // Coarsen into 10 equal-span time bins
    const bins = 10;
    const binWidth = Math.max(1, spanMs / bins);
    const counts = new Array<number>(bins).fill(0);
    for (let i = 0; i < count; i++) {
      let idx = Math.floor((sorted[i].getTime() - earliestDate.getTime()) / binWidth);
      if (idx >= bins) idx = bins - 1;
      if (idx < 0) idx = 0;
      counts[idx]++;
    }
    timelineBins = counts.map((c, idx) => {
      const d = new Date(earliestDate.getTime() + idx * binWidth);
      const label = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      return { label, count: c };
    });
  }

  return {
    count,
    earliest: earliestDate.toISOString().slice(0, 10),
    latest: latestDate.toISOString().slice(0, 10),
    spanDays,
    granularityHint,
    timelineBins,
  };
}

function formatRawValue(val: unknown): string {
  if (val instanceof Date) {
    return val.toISOString().slice(0, 10);
  }
  return String(val).trim();
}

export async function parseUploadedFile(file: File): Promise<ParsedWorkbook> {
  if (!file) {
    throw new Error('No file was provided.');
  }
  if (file.size === 0) {
    throw new Error('The uploaded file is empty (0 bytes).');
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(
      `File exceeds the 25 MB upload limit (${(file.size / (1024 * 1024)).toFixed(1)} MB). Please upload a smaller extract.`
    );
  }

  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith('.csv')) {
    const text = await file.text();
    if (!text.trim()) {
      throw new Error('The CSV file contains no readable data.');
    }
    // Check for binary data disguised as CSV (e.g. null bytes or PK zip signature)
    if (text.includes('\u0000') || text.startsWith('PK\u0003\u0004')) {
      throw new Error(
        'This file appears to be binary or compressed rather than plain CSV text. Please upload a valid UTF-8 CSV or Excel (.xlsx/.xls) file.'
      );
    }

    const parsed = Papa.parse<unknown[]>(text, {
      header: false,
      skipEmptyLines: 'greedy',
      dynamicTyping: false,
    });

    if (parsed.errors.length > 0 && parsed.data.length === 0) {
      throw new Error(`Malformed CSV file: ${parsed.errors[0].message}`);
    }

    const matrix = parsed.data.filter(
      (row) => Array.isArray(row) && row.some((cell) => !isMissingValue(cell))
    );

    if (matrix.length === 0) {
      throw new Error('The CSV file has no non-empty rows.');
    }
    if (matrix.length < 2) {
      throw new Error(
        'The CSV file contains headers only and 0 data rows. At least 1 data row is required for profiling.'
      );
    }

    const headers = normalizeHeaderList(matrix[0]);
    const rows: Record<string, unknown>[] = [];
    for (let r = 1; r < matrix.length; r++) {
      const rawRow = matrix[r];
      const obj: Record<string, unknown> = {};
      for (let c = 0; c < headers.length; c++) {
        obj[headers[c]] = rawRow[c] ?? '';
      }
      rows.push(obj);
    }

    return {
      fileName: file.name,
      fileSizeBytes: file.size,
      fileFormat: 'csv',
      sheetNames: ['CSV Data'],
      csvHeaders: headers,
      csvRows: rows,
    };
  }

  if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
    const buffer = await file.arrayBuffer();
    let workbook: XLSX.WorkBook;
    try {
      workbook = XLSX.read(buffer, {
        type: 'array',
        cellDates: true,
        dense: false,
      });
    } catch {
      throw new Error(
        'Unable to read this Excel file. The workbook may be corrupted, password-protected, or in an unsupported legacy format.'
      );
    }

    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error('This Excel workbook does not contain any worksheets.');
    }

    return {
      fileName: file.name,
      fileSizeBytes: file.size,
      fileFormat: lowerName.endsWith('.xlsx') ? 'xlsx' : 'xls',
      sheetNames: workbook.SheetNames,
      workbook,
    };
  }

  throw new Error(
    `Unsupported file format for "${file.name}". Please upload a .csv, .xlsx, or .xls file.`
  );
}

export function extractSheetRows(
  parsed: ParsedWorkbook,
  sheetName?: string
): { selectedSheet: string; headers: string[]; rows: Record<string, unknown>[] } {
  if (parsed.fileFormat === 'csv') {
    return {
      selectedSheet: 'CSV Data',
      headers: parsed.csvHeaders ?? [],
      rows: parsed.csvRows ?? [],
    };
  }

  const workbook = parsed.workbook;
  if (!workbook) {
    throw new Error('Workbook state is missing. Please re-upload the file.');
  }

  const targetSheet =
    sheetName && parsed.sheetNames.includes(sheetName)
      ? sheetName
      : parsed.sheetNames[0];

  const sheet = workbook.Sheets[targetSheet];
  if (!sheet) {
    throw new Error(`Worksheet "${targetSheet}" could not be found.`);
  }

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    blankrows: false,
  });

  const nonEmptyMatrix = matrix.filter(
    (row) => Array.isArray(row) && row.some((cell) => !isMissingValue(cell))
  );

  if (nonEmptyMatrix.length === 0) {
    throw new Error(
      `Worksheet "${targetSheet}" is empty. Please choose another worksheet or upload a different file.`
    );
  }
  if (nonEmptyMatrix.length < 2) {
    throw new Error(
      `Worksheet "${targetSheet}" has headers only and 0 data rows.`
    );
  }

  const headers = normalizeHeaderList(nonEmptyMatrix[0]);
  const rows: Record<string, unknown>[] = [];
  for (let r = 1; r < nonEmptyMatrix.length; r++) {
    const rawRow = nonEmptyMatrix[r];
    const obj: Record<string, unknown> = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = rawRow[c] ?? '';
    }
    rows.push(obj);
  }

  return {
    selectedSheet: targetSheet,
    headers,
    rows,
  };
}

export function profileDataset(
  parsed: ParsedWorkbook,
  sheetName?: string
): { profile: DatasetProfile; rows: Record<string, unknown>[] } {
  const { selectedSheet, headers, rows } = extractSheetRows(parsed, sheetName);
  const rowCount = rows.length;
  const columnCount = headers.length;

  if (rowCount === 0 || columnCount === 0) {
    throw new Error('The selected worksheet contains no tabular records.');
  }

  // Duplicate & complete row counts
  const rowSignatures = new Set<string>();
  let duplicateRowCount = 0;
  let completeRowCount = 0;

  for (let r = 0; r < rowCount; r++) {
    const row = rows[r];
    let hasMissing = false;
    const parts: string[] = [];
    for (let c = 0; c < columnCount; c++) {
      const val = row[headers[c]];
      if (isMissingValue(val)) {
        hasMissing = true;
        parts.push('__MISSING__');
      } else {
        parts.push(formatRawValue(val));
      }
    }
    if (!hasMissing) completeRowCount++;
    const sig = JSON.stringify(parts);
    if (rowSignatures.has(sig)) {
      duplicateRowCount++;
    } else {
      rowSignatures.add(sig);
    }
  }

  let totalMissingCells = 0;
  const typeBreakdown: DatasetProfile['typeBreakdown'] = {
    numeric: 0,
    categorical: 0,
    date: 0,
    boolean: 0,
    text: 0,
    identifier: 0,
    empty: 0,
  };

  const columns: ColumnProfile[] = headers.map((colName) => {
    let missingCount = 0;
    const nonMissingRaw: unknown[] = [];
    const stringValues: string[] = [];
    const uniqueSet = new Set<string>();
    const freqMap = new Map<string, number>();

    const parsedNumbers: number[] = [];
    const parsedDates: Date[] = [];
    let boolCount = 0;
    let totalTextLen = 0;

    for (let r = 0; r < rowCount; r++) {
      const val = rows[r][colName];
      if (isMissingValue(val)) {
        missingCount++;
        continue;
      }
      nonMissingRaw.push(val);
      const strVal = formatRawValue(val);
      stringValues.push(strVal);
      uniqueSet.add(strVal);
      freqMap.set(strVal, (freqMap.get(strVal) ?? 0) + 1);
      totalTextLen += strVal.length;

      const num = parseCleanNumber(val);
      if (num !== null) {
        parsedNumbers.push(num);
      } else {
        const dt = parseDateValue(val);
        if (dt !== null) {
          parsedDates.push(dt);
        }
      }

      if (isBooleanToken(val)) {
        boolCount++;
      }
    }

    const nonMissingCount = nonMissingRaw.length;
    totalMissingCells += missingCount;
    const missingPercent = roundNum((missingCount / rowCount) * 100, 2);
    const uniqueCount = uniqueSet.size;
    const uniquePercent =
      nonMissingCount > 0 ? roundNum((uniqueCount / nonMissingCount) * 100, 2) : 0;
    const isConstant = nonMissingCount > 0 && uniqueCount <= 1;
    const avgTextLength =
      nonMissingCount > 0 ? roundNum(totalTextLen / nonMissingCount, 1) : 0;

    const sampleValues = Array.from(uniqueSet)
      .slice(0, 5)
      .map((s) => (s.length > 48 ? `${s.slice(0, 45)}...` : s));

    // Infer column type
    let inferredType: InferredColumnType = 'text';
    let typeDetail = 'Text';
    let isPotentialId = false;

    const idNameHint = /(^id$|_id$|^uuid$|_key$|_code$|account_no|customer_id|order_id|user_id)/i.test(
      colName.trim()
    );

    if (nonMissingCount === 0) {
      inferredType = 'empty';
      typeDetail = 'All values missing';
    } else if (boolCount / nonMissingCount >= 0.9 && uniqueCount <= 2) {
      inferredType = 'boolean';
      typeDetail = 'Boolean (True/False or Yes/No)';
    } else if (parsedDates.length / nonMissingCount >= 0.85) {
      inferredType = 'date';
      typeDetail = 'Date / Timestamp';
    } else if (parsedNumbers.length / nonMissingCount >= 0.85) {
      const allIntegers = parsedNumbers.every((n) => Number.isInteger(n));
      const uniqueNums = new Set(parsedNumbers);
      const isBinary01 =
        uniqueNums.size <= 2 &&
        Array.from(uniqueNums).every((n) => n === 0 || n === 1);

      if (idNameHint && uniquePercent >= 90 && nonMissingCount >= 10) {
        inferredType = 'identifier';
        typeDetail = 'Numeric Identifier';
        isPotentialId = true;
      } else {
        inferredType = 'numeric';
        typeDetail = isBinary01
          ? 'Binary Numeric (0/1)'
          : allIntegers
            ? 'Integer Numeric'
            : 'Continuous Decimal';
      }
    } else {
      const looksLikeHighCardId =
        (idNameHint && uniquePercent >= 80 && nonMissingCount >= 5) ||
        (uniquePercent >= 96 && nonMissingCount >= 20 && avgTextLength <= 36);

      if (looksLikeHighCardId) {
        inferredType = 'identifier';
        typeDetail = 'Unique Identifier / Code';
        isPotentialId = true;
      } else if (
        uniqueCount <= Math.max(25, Math.floor(nonMissingCount * 0.35)) &&
        avgTextLength <= 60
      ) {
        inferredType = 'categorical';
        typeDetail = `Categorical (${uniqueCount} distinct levels)`;
      } else {
        inferredType = 'text';
        typeDetail =
          avgTextLength > 50 ? 'Free-form Text' : 'High-Cardinality Text';
      }
    }

    typeBreakdown[inferredType]++;

    let numericStats: NumericStats | undefined;
    if (inferredType === 'numeric' && parsedNumbers.length > 0) {
      numericStats = computeNumericStats(parsedNumbers);
    }

    let dateStats: DateStats | undefined;
    if (inferredType === 'date' && parsedDates.length > 0) {
      dateStats = computeDateStats(parsedDates);
    }

    let topFrequencies: FrequencyEntry[] | undefined;
    if (
      inferredType === 'categorical' ||
      inferredType === 'boolean' ||
      inferredType === 'text' ||
      (inferredType === 'numeric' && uniqueCount <= 12)
    ) {
      topFrequencies = Array.from(freqMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([value, count]) => ({
          value: value.length > 48 ? `${value.slice(0, 45)}...` : value,
          count,
          percent: roundNum((count / nonMissingCount) * 100, 2),
        }));
    }

    const qualityFlags: string[] = [];
    if (missingPercent > 0) {
      qualityFlags.push(
        missingPercent >= 30
          ? `High missingness (${missingPercent}%)`
          : `${missingPercent}% missing`
      );
    }
    if (isConstant) {
      qualityFlags.push('Zero variance (constant value)');
    }
    if (isPotentialId) {
      qualityFlags.push('Likely identifier column (exclude from modeling features)');
    }
    if (numericStats && numericStats.outlierCount > 0) {
      qualityFlags.push(
        `${numericStats.outlierCount} potential IQR outlier${numericStats.outlierCount > 1 ? 's' : ''}`
      );
    }
    if (inferredType === 'numeric' && parsedNumbers.length < nonMissingCount) {
      const nonNumericCount = nonMissingCount - parsedNumbers.length;
      qualityFlags.push(`${nonNumericCount} non-numeric string value(s) in numeric column`);
    }

    return {
      name: colName,
      inferredType,
      typeDetail,
      totalCount: rowCount,
      nonMissingCount,
      missingCount,
      missingPercent,
      uniqueCount,
      uniquePercent,
      isConstant,
      isPotentialId,
      sampleValues,
      numericStats,
      topFrequencies,
      dateStats,
      avgTextLength,
      qualityFlags,
    };
  });

  const totalCells = rowCount * columnCount;
  const overallMissingPercent = roundNum((totalMissingCells / totalCells) * 100, 2);
  const completenessPercent = roundNum(100 - overallMissingPercent, 2);
  const duplicateRowPercent = roundNum((duplicateRowCount / rowCount) * 100, 2);

  const qualityIssues: string[] = [];
  if (rowCount < 30) {
    qualityIssues.push(
      `Small sample size (${rowCount} rows) limits predictive modeling power; exploratory or classical statistical tests are safer.`
    );
  }
  if (duplicateRowCount > 0) {
    qualityIssues.push(
      `${duplicateRowCount} exact duplicate row${duplicateRowCount > 1 ? 's' : ''} detected (${duplicateRowPercent}% of dataset).`
    );
  }
  const highMissingCols = columns.filter((c) => c.missingPercent >= 25);
  if (highMissingCols.length > 0) {
    qualityIssues.push(
      `${highMissingCols.length} column${highMissingCols.length > 1 ? 's have' : ' has'} >=25% missing values (${highMissingCols.map((c) => c.name).slice(0, 4).join(', ')}).`
    );
  }
  const constantCols = columns.filter((c) => c.isConstant || c.inferredType === 'empty');
  if (constantCols.length > 0) {
    qualityIssues.push(
      `${constantCols.length} constant or empty column${constantCols.length > 1 ? 's carry' : ' carries'} zero analytical variance.`
    );
  }
  const outlierCols = columns.filter(
    (c) => c.numericStats && c.numericStats.outlierCount > 0
  );
  if (outlierCols.length > 0) {
    qualityIssues.push(
      `Potential IQR outliers detected across ${outlierCols.length} numeric column${outlierCols.length > 1 ? 's' : ''}.`
    );
  }

  return {
    profile: {
      fileName: parsed.fileName,
      fileSizeBytes: parsed.fileSizeBytes,
      fileFormat: parsed.fileFormat,
      sheetNames: parsed.sheetNames,
      selectedSheet,
      rowCount,
      columnCount,
      totalCells,
      totalMissingCells,
      overallMissingPercent,
      completenessPercent,
      duplicateRowCount,
      duplicateRowPercent,
      completeRowCount,
      typeBreakdown,
      columns,
      qualityIssues,
      profiledAtIso: new Date().toISOString(),
    },
    rows,
  };
}

function isSensitiveColumn(col: ColumnProfile, rows: Record<string, unknown>[]): boolean {
  if (PII_NAME_REGEX.test(col.name)) return true;

  // Inspect up to 25 sample values for email/phone/SSN patterns
  let checked = 0;
  for (let i = 0; i < rows.length && checked < 25; i++) {
    const val = rows[i][col.name];
    if (isMissingValue(val)) continue;
    checked++;
    const s = formatRawValue(val);
    if (
      EMAIL_VALUE_REGEX.test(s) ||
      SSN_VALUE_REGEX.test(s) ||
      (PHONE_VALUE_REGEX.test(s) && s.replace(/\D/g, '').length >= 7)
    ) {
      return true;
    }
  }
  return false;
}

export function buildSanitizedGeminiPayload(
  profile: DatasetProfile,
  rows: Record<string, unknown>[]
): SanitizedDatasetPayload {
  const redactedColumns: string[] = [];
  const piiSet = new Set<string>();

  for (const col of profile.columns) {
    if (isSensitiveColumn(col, rows)) {
      piiSet.add(col.name);
      redactedColumns.push(col.name);
    }
  }

  const columns: SanitizedColumnSummary[] = profile.columns.map((col) => {
    const isPii = piiSet.has(col.name);
    const summary: SanitizedColumnSummary = {
      name: col.name,
      inferredType: col.inferredType,
      typeDetail: col.typeDetail,
      missingCount: col.missingCount,
      missingPercent: col.missingPercent,
      uniqueCount: col.uniqueCount,
      uniquePercent: col.uniquePercent,
      isConstant: col.isConstant,
      isPotentialId: col.isPotentialId,
      isPiiRedacted: isPii,
      qualityFlags: col.qualityFlags,
    };

    if (col.numericStats && !isPii) {
      summary.numericSummary = {
        min: col.numericStats.min,
        max: col.numericStats.max,
        mean: col.numericStats.mean,
        median: col.numericStats.median,
        stdDev: col.numericStats.stdDev,
        q1: col.numericStats.q1,
        q3: col.numericStats.q3,
        outlierCount: col.numericStats.outlierCount,
        outlierPercent: col.numericStats.outlierPercent,
      };
    }

    if (col.topFrequencies && !isPii && col.inferredType !== 'text') {
      summary.topCategories = col.topFrequencies.slice(0, 6);
    }

    if (col.dateStats) {
      summary.dateSummary = {
        earliest: col.dateStats.earliest,
        latest: col.dateStats.latest,
        spanDays: col.dateStats.spanDays,
        granularityHint: col.dateStats.granularityHint,
      };
    }

    return summary;
  });

  // Build at most 5 anonymized sample rows (never send full raw dataset)
  const sampleCount = Math.min(5, rows.length);
  const anonymizedSampleRows: Record<string, string>[] = [];

  for (let r = 0; r < sampleCount; r++) {
    const row = rows[r];
    const safeRow: Record<string, string> = {};
    for (const col of profile.columns) {
      const val = row[col.name];
      if (isMissingValue(val)) {
        safeRow[col.name] = '';
      } else if (piiSet.has(col.name)) {
        safeRow[col.name] = '[REDACTED_PII]';
      } else if (col.isPotentialId) {
        safeRow[col.name] = `[ID_${r + 1}]`;
      } else {
        const s = formatRawValue(val);
        safeRow[col.name] = s.length > 48 ? `${s.slice(0, 45)}...` : s;
      }
    }
    anonymizedSampleRows.push(safeRow);
  }

  return {
    fileName: profile.fileName,
    selectedSheet: profile.selectedSheet,
    rowCount: profile.rowCount,
    columnCount: profile.columnCount,
    overallMissingPercent: profile.overallMissingPercent,
    duplicateRowCount: profile.duplicateRowCount,
    duplicateRowPercent: profile.duplicateRowPercent,
    completeRowCount: profile.completeRowCount,
    typeBreakdown: profile.typeBreakdown,
    columns,
    anonymizedSampleRows,
    redactedColumns,
  };
}
