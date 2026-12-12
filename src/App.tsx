import { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import type { AdvisorAnalysis, DatasetProfile } from './types/analytics';
import {
  buildSanitizedGeminiPayload,
  parseUploadedFile,
  profileDataset,
  type ParsedWorkbook,
} from './utils/profiler';
import { getSampleCsvContent, triggerSampleCsvDownload } from './utils/sampleData';
import { exportAnalysisPdf } from './utils/pdfReport';
import { UploadSection } from './components/UploadSection';
import { ProfileDashboard } from './components/ProfileDashboard';
import { AdvisoryDashboard } from './components/AdvisoryDashboard';

export default function App() {
  const [parsedWorkbook, setParsedWorkbook] = useState<ParsedWorkbook | null>(null);
  const [profile, setProfile] = useState<DatasetProfile | null>(null);
  const [rawRows, setRawRows] = useState<Record<string, unknown>[]>([]);
  const [analysis, setAnalysis] = useState<AdvisorAnalysis | null>(null);

  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const handleFileSelected = async (file: File) => {
    setIsParsing(true);
    setParseError(null);
    setAnalyzeError(null);
    setAnalysis(null);

    try {
      const parsed = await parseUploadedFile(file);
      const { profile: computedProfile, rows } = profileDataset(parsed);
      setParsedWorkbook(parsed);
      setProfile(computedProfile);
      setRawRows(rows);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred while reading the dataset.';
      setParseError(message);
    } finally {
      setIsParsing(false);
    }
  };

  const handleLoadSampleDataset = async () => {
    const csv = getSampleCsvContent();
    const sampleFile = new File([csv], 'venture_growth_customer_metrics.csv', {
      type: 'text/csv',
    });
    await handleFileSelected(sampleFile);
  };

  const handleSelectSheet = (sheetName: string) => {
    if (!parsedWorkbook) return;
    setParseError(null);
    setAnalyzeError(null);
    setAnalysis(null);

    try {
      const { profile: computedProfile, rows } = profileDataset(
        parsedWorkbook,
        sheetName
      );
      setProfile(computedProfile);
      setRawRows(rows);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : `Failed to profile worksheet "${sheetName}".`;
      setParseError(message);
    }
  };

  const handleResetUpload = () => {
    setParsedWorkbook(null);
    setProfile(null);
    setRawRows([]);
    setAnalysis(null);
    setParseError(null);
    setAnalyzeError(null);
  };

  const handleAnalyzeDataset = async () => {
    if (!profile || rawRows.length === 0) return;
    setIsAnalyzing(true);
    setAnalyzeError(null);

    try {
      const sanitizedPayload = buildSanitizedGeminiPayload(profile, rawRows);
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sanitizedPayload),
      });

      const payload = (await response.json()) as {
        analysis?: AdvisorAnalysis;
        error?: string;
      };

      if (!response.ok || !payload.analysis) {
        throw new Error(
          payload.error || `Analysis request failed (status ${response.status}).`
        );
      }

      setAnalysis(payload.analysis);
      setTimeout(() => {
        document
          .getElementById('advisory-report')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to complete AI analysis. Please try again.';
      setAnalyzeError(message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDownloadPdf = () => {
    if (!profile) return;
    setIsExportingPdf(true);
    try {
      exportAnalysisPdf(profile, analysis);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handlePrintReport = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Navigation Bar: Strict 3-Zone Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#upload-guide"
            onClick={(e) => {
              if (profile) {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            AI-Powered Data Analytics Advisor
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#upload-guide"
              onClick={(e) => {
                if (profile) {
                  e.preventDefault();
                  handleResetUpload();
                }
              }}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Upload & Guide
            </a>
            <a
              href="#overview-quality"
              className={`transition-colors whitespace-nowrap shrink-0 ${
                profile
                  ? 'hover:text-slate-900'
                  : 'text-slate-400 pointer-events-none'
              }`}
            >
              Overview & Quality
            </a>
            <a
              href="#column-analysis"
              className={`transition-colors whitespace-nowrap shrink-0 ${
                profile
                  ? 'hover:text-slate-900'
                  : 'text-slate-400 pointer-events-none'
              }`}
            >
              Column Analysis
            </a>
            <a
              href="#advisory-report"
              className={`transition-colors whitespace-nowrap shrink-0 ${
                analysis
                  ? 'hover:text-slate-900'
                  : 'text-slate-400 pointer-events-none'
              }`}
            >
              Advisory Report
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {profile ? (
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isExportingPdf}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {isExportingPdf ? 'Exporting...' : 'Download Report'}
              </button>
            ) : (
              <button
                type="button"
                onClick={triggerSampleCsvDownload}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sample CSV
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10 print-container">
        {!profile ? (
          <UploadSection
            onFileSelected={handleFileSelected}
            onLoadSampleDataset={handleLoadSampleDataset}
            isParsing={isParsing}
            errorMessage={parseError}
          />
        ) : (
          <>
            {parseError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800 no-print"
              >
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-red-600" />
                <div>
                  <p className="font-semibold">Worksheet error</p>
                  <p className="mt-0.5 text-xs text-red-700">{parseError}</p>
                </div>
              </div>
            )}

            <ProfileDashboard
              profile={profile}
              onSelectSheet={handleSelectSheet}
              onAnalyzeDataset={handleAnalyzeDataset}
              onResetUpload={handleResetUpload}
              isAnalyzing={isAnalyzing}
              hasAnalysis={Boolean(analysis)}
            />

            {/* Privacy & AI Call Trigger Strip when Analysis hasn't run yet */}
            {!analysis && !isAnalyzing && !analyzeError && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="h-5 w-5 text-blue-700 mt-0.5 shrink-0" />
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Ready for AI Analytical & Algorithm Advisory
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 max-w-2xl">
                      Clicking Analyze Dataset sends only the compact statistical summary above and up to 5 anonymized sample rows (with personal identifiers redacted) to our server-side Gemini advisor.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleAnalyzeDataset}
                  className="rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Analyze Dataset
                </button>
              </div>
            )}

            {/* Loading Indicator for Gemini Analysis */}
            {isAnalyzing && (
              <div
                aria-live="polite"
                className="bg-white border border-slate-200 rounded-xl p-8 space-y-4 no-print"
              >
                <div className="flex items-center gap-3">
                  <Loader2 className="h-5 w-5 text-blue-700 animate-spin shrink-0" />
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      Generating Dataset-Grounded Recommendations...
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Evaluating candidate target variables, data sufficiency, algorithm suitability scores, statistical tests, and venture applications.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  <div className="h-20 rounded-lg bg-slate-100 animate-pulse" />
                  <div className="h-20 rounded-lg bg-slate-100 animate-pulse" />
                  <div className="h-20 rounded-lg bg-slate-100 animate-pulse" />
                </div>
              </div>
            )}

            {/* Error State for Gemini Analysis */}
            {analyzeError && !isAnalyzing && (
              <div
                role="alert"
                className="bg-red-50 border border-red-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 shrink-0" />
                  <div>
                    <h3 className="text-sm font-semibold text-red-900">
                      AI Advisory Request Failed
                    </h3>
                    <p className="mt-1 text-xs text-red-800">{analyzeError}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleAnalyzeDataset}
                  className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Retry Analysis
                </button>
              </div>
            )}

            {/* Complete Advisory Dashboard */}
            {analysis && !isAnalyzing && (
              <>
                <div className="flex items-center gap-2 text-xs text-emerald-700 font-medium no-print">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    Advisory report generated for {profile.fileName} ({profile.selectedSheet})
                  </span>
                </div>
                <AdvisoryDashboard
                  analysis={analysis}
                  onDownloadPdf={handleDownloadPdf}
                  onPrintReport={handlePrintReport}
                  isExportingPdf={isExportingPdf}
                />
              </>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-auto no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            AI-Powered Data Analytics Advisor · University Entrepreneurship & Innovation Project
          </span>
          <span>
            Deterministic client-side profiling · Server-side Gemini advisory
          </span>
        </div>
      </footer>
    </div>
  );
}
