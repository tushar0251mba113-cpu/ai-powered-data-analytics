export type InferredColumnType =
  | 'numeric'
  | 'categorical'
  | 'date'
  | 'boolean'
  | 'text'
  | 'identifier'
  | 'empty';

export interface HistogramBin {
  label: string;
  min: number;
  max: number;
  count: number;
}

export interface FrequencyEntry {
  value: string;
  count: number;
  percent: number;
}

export interface NumericStats {
  count: number;
  min: number;
  max: number;
  mean: number;
  median: number;
  stdDev: number;
  q1: number;
  q3: number;
  iqr: number;
  outlierCount: number;
  outlierPercent: number;
  lowerFence: number;
  upperFence: number;
  outlierExamples: number[];
  histogram: HistogramBin[];
}

export interface DateStats {
  count: number;
  earliest: string;
  latest: string;
  spanDays: number;
  granularityHint: string;
  timelineBins: { label: string; count: number }[];
}

export interface ColumnProfile {
  name: string;
  inferredType: InferredColumnType;
  typeDetail: string;
  totalCount: number;
  nonMissingCount: number;
  missingCount: number;
  missingPercent: number;
  uniqueCount: number;
  uniquePercent: number;
  isConstant: boolean;
  isPotentialId: boolean;
  sampleValues: string[];
  numericStats?: NumericStats;
  topFrequencies?: FrequencyEntry[];
  dateStats?: DateStats;
  avgTextLength?: number;
  qualityFlags: string[];
}

export interface DatasetProfile {
  fileName: string;
  fileSizeBytes: number;
  fileFormat: 'csv' | 'xlsx' | 'xls';
  sheetNames: string[];
  selectedSheet: string;
  rowCount: number;
  columnCount: number;
  totalCells: number;
  totalMissingCells: number;
  overallMissingPercent: number;
  completenessPercent: number;
  duplicateRowCount: number;
  duplicateRowPercent: number;
  completeRowCount: number;
  typeBreakdown: {
    numeric: number;
    categorical: number;
    date: number;
    boolean: number;
    text: number;
    identifier: number;
    empty: number;
  };
  columns: ColumnProfile[];
  qualityIssues: string[];
  profiledAtIso: string;
}

export interface SanitizedColumnSummary {
  name: string;
  inferredType: InferredColumnType;
  typeDetail: string;
  missingCount: number;
  missingPercent: number;
  uniqueCount: number;
  uniquePercent: number;
  isConstant: boolean;
  isPotentialId: boolean;
  isPiiRedacted: boolean;
  numericSummary?: {
    min: number;
    max: number;
    mean: number;
    median: number;
    stdDev: number;
    q1: number;
    q3: number;
    outlierCount: number;
    outlierPercent: number;
  };
  topCategories?: { value: string; count: number; percent: number }[];
  dateSummary?: {
    earliest: string;
    latest: string;
    spanDays: number;
    granularityHint: string;
  };
  qualityFlags: string[];
}

export interface SanitizedDatasetPayload {
  fileName: string;
  selectedSheet: string;
  rowCount: number;
  columnCount: number;
  overallMissingPercent: number;
  duplicateRowCount: number;
  duplicateRowPercent: number;
  completeRowCount: number;
  typeBreakdown: DatasetProfile['typeBreakdown'];
  columns: SanitizedColumnSummary[];
  anonymizedSampleRows: Record<string, string>[];
  redactedColumns: string[];
}

export interface BusinessObjectiveItem {
  objectiveTitle: string;
  description: string;
  analyticalTaskType: string;
  candidateTargetVariable: string;
  candidateInputFeatures: string[];
  feasibilityLevel: 'High' | 'Moderate' | 'Low';
  feasibilityNote: string;
}

export interface AlgorithmRecommendation {
  rank: number;
  algorithmName: string;
  category: string;
  targetObjective: string;
  suitabilityScore: number;
  whyItFits: string;
  assumptions: string[];
  preprocessingRequirements: string[];
  strengths: string[];
  limitations: string[];
  expectedOutputs: string[];
}

export interface BestAlgorithmMapping {
  objective: string;
  bestAlgorithm: string;
  runnerUp: string;
  selectionRationale: string;
  keySuccessMetric: string;
}

export interface StatisticalTechniqueItem {
  techniqueName: string;
  purpose: string;
  applicableColumns: string[];
  insightUnlocked: string;
}

export interface BusinessApplicationItem {
  applicationTitle: string;
  stakeholderValue: string;
  decisionSupported: string;
  requiredSignals: string[];
}

export interface DataSufficiencyAssessment {
  hasReliableTarget: boolean;
  isSufficientForPredictiveModeling: boolean;
  verdictSummary: string;
  targetVariableFindings: string;
  sampleSizeAndPowerAssessment: string;
}

export interface AdvisorAnalysis {
  datasetDomainSummary: string;
  dataSufficiency: DataSufficiencyAssessment;
  businessObjectives: BusinessObjectiveItem[];
  rankedAlgorithms: AlgorithmRecommendation[];
  bestAlgorithmByObjective: BestAlgorithmMapping[];
  statisticalTechniques: StatisticalTechniqueItem[];
  businessApplications: BusinessApplicationItem[];
  expectedOutcomes: string[];
  limitations: string[];
  suggestedNextSteps: string[];
  advisoryDisclaimer: string;
}
