import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Download, FileSpreadsheet, Upload, AlertCircle, Play } from 'lucide-react';
import { triggerSampleCsvDownload } from '../utils/sampleData';

interface UploadSectionProps {
  onFileSelected: (file: File) => void;
  onLoadSampleDataset: () => void;
  isParsing: boolean;
  errorMessage: string | null;
}

export function UploadSection({
  onFileSelected,
  onLoadSampleDataset,
  isParsing,
  errorMessage,
}: UploadSectionProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    e.target.value = '';
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  return (
    <section id="upload-guide" className="space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Hero + Upload Zone */}
        <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div>
            <p className="text-xs font-medium text-blue-700 tracking-wide">
              Entrepreneurship & Innovation Analytics Workspace
            </p>
            <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Turn raw startup datasets into rigorous analytical strategy
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              Upload any CSV or Excel workbook to compute exact statistical profiles locally in your browser, audit data quality, and generate dataset-grounded algorithm and business recommendations.
            </p>
          </div>

          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`mt-6 rounded-lg border-2 border-dashed p-6 sm:p-8 text-center transition-colors ${
              isDragging
                ? 'border-blue-700 bg-blue-50/50'
                : 'border-slate-300 bg-slate-50/70 hover:border-slate-400'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Upload CSV or Excel dataset"
            />
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-700">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-900">
              Drop a CSV or Excel (.xlsx, .xls) file here
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Maximum file size 25 MB · Multi-sheet workbooks supported · Sensitive records stay in your browser
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isParsing}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                {isParsing ? 'Profiling Dataset...' : 'Select Dataset File'}
              </button>
              <button
                type="button"
                onClick={onLoadSampleDataset}
                disabled={isParsing}
                className="inline-flex items-center gap-2 rounded-lg bg-white border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="h-4 w-4 text-blue-700" />
                Load Sample Venture CSV
              </button>
              <button
                type="button"
                onClick={triggerSampleCsvDownload}
                className="inline-flex items-center gap-2 rounded-lg bg-transparent px-3 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Download Sample CSV
              </button>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-red-600" />
              <div>
                <p className="font-medium">Unable to process file</p>
                <p className="mt-0.5 text-xs text-red-700">{errorMessage}</p>
              </div>
            </div>
          )}
        </div>

        {/* Right How to Use Guide */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              How to Use the Advisor
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Four-step workflow from raw spreadsheet to executive report
            </p>

            <ol className="mt-6 space-y-5 divide-y divide-slate-100">
              <li className="pt-0">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                    01.
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Upload CSV or Excel Workbook
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      Drop your spreadsheet or try the built-in startup customer churn & revenue sample CSV. Multi-sheet Excel files let you pick any worksheet.
                    </p>
                  </div>
                </div>
              </li>
              <li className="pt-4">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                    02.
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Inspect Exact Statistical Profile
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      All row counts, missingness percentages, duplicates, quartiles, standard deviations, IQR outliers, and distributions are computed deterministically in code.
                    </p>
                  </div>
                </div>
              </li>
              <li className="pt-4">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                    03.
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Generate AI Methodology Advisory
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      Click Analyze Dataset to send only an anonymized compact statistical profile to our server-side Gemini advisor for ranked algorithm and business recommendations.
                    </p>
                  </div>
                </div>
              </li>
              <li className="pt-4">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                    04.
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Export Printable PDF Report
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      Download a structured multi-page PDF report or print directly for project submissions, mentor reviews, and implementation planning.
                    </p>
                  </div>
                </div>
              </li>
            </ol>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500">
            Privacy guarantee: Full raw rows and personal identifiers (emails, phones, names) are never transmitted to the AI model.
          </div>
        </div>
      </div>
    </section>
  );
}
