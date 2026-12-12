import {
  AlertCircle,
  CheckCircle2,
  Download,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import type { AdvisorAnalysis } from '../types/analytics';
import { AlgorithmSuitabilityChart } from './Charts';

interface AdvisoryDashboardProps {
  analysis: AdvisorAnalysis;
  onDownloadPdf: () => void;
  onPrintReport: () => void;
  isExportingPdf: boolean;
}

export function AdvisoryDashboard({
  analysis,
  onDownloadPdf,
  onPrintReport,
  isExportingPdf,
}: AdvisoryDashboardProps) {
  return (
    <div id="advisory-report" className="space-y-10 pt-4 border-t border-slate-200">
      {/* Advisory Header & Export Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-700">
            AI Methodology & Entrepreneurship Advisory
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">
            Analytical Recommendations & Strategy Report
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0 no-print">
          <button
            type="button"
            onClick={onPrintReport}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            Print View
          </button>
          <button
            type="button"
            onClick={onDownloadPdf}
            disabled={isExportingPdf}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            {isExportingPdf ? 'Generating PDF...' : 'Download Report (PDF)'}
          </button>
        </div>
      </div>

      {/* Domain Summary & Data Sufficiency Assessment */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 print-break-inside-avoid">
        <p className="text-sm text-slate-700 leading-relaxed">
          {analysis.datasetDomainSummary}
        </p>

        <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              {analysis.dataSufficiency.hasReliableTarget ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0" />
              )}
              <span>
                Target Variable Status:{' '}
                {analysis.dataSufficiency.hasReliableTarget
                  ? 'Candidate Target Identified'
                  : 'No Reliable Supervised Target'}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              {analysis.dataSufficiency.targetVariableFindings}
            </p>
          </div>

          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              {analysis.dataSufficiency.isSufficientForPredictiveModeling ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
              )}
              <span>
                Modeling Readiness:{' '}
                {analysis.dataSufficiency.isSufficientForPredictiveModeling
                  ? 'Sufficient for Modeling'
                  : 'Exploratory / Limited Power'}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              {analysis.dataSufficiency.sampleSizeAndPowerAssessment}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-900">
              Overall Data Readiness Verdict
            </p>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              {analysis.dataSufficiency.verdictSummary}
            </p>
          </div>
        </div>
      </div>

      {/* Section: Business Objectives */}
      <section className="space-y-4">
        <div>
          <h3 className="text-xl font-bold text-slate-900">Business Objectives</h3>
          <p className="mt-1 text-sm text-slate-600">
            Analytical goals, candidate target variables, and input features justified by the dataset.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {analysis.businessObjectives.map((obj, idx) => (
            <div
              key={idx}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 print-break-inside-avoid"
            >
              <div className="flex items-start justify-between gap-3">
                <h4 className="text-base font-semibold text-slate-900">
                  {obj.objectiveTitle}
                </h4>
                <span
                  className={`text-xs font-medium shrink-0 ${
                    obj.feasibilityLevel === 'High'
                      ? 'text-emerald-700'
                      : obj.feasibilityLevel === 'Low'
                        ? 'text-red-700'
                        : 'text-amber-700'
                  }`}
                >
                  {obj.feasibilityLevel} Feasibility
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Task: {obj.analyticalTaskType} · Target:{' '}
                <span className="font-mono text-slate-800">
                  {obj.candidateTargetVariable}
                </span>
              </p>
              <p className="text-sm text-slate-700 leading-relaxed">
                {obj.description}
              </p>
              <div className="pt-2 border-t border-slate-100 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Input Features: </span>
                <span className="font-mono">
                  {obj.candidateInputFeatures.length > 0
                    ? obj.candidateInputFeatures.join(', ')
                    : 'Not applicable'}
                </span>
              </div>
              <p className="text-xs text-slate-500">{obj.feasibilityNote}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section: Best Algorithm by Objective */}
      <section className="space-y-4 print-break-inside-avoid">
        <div>
          <h3 className="text-xl font-bold text-slate-900">
            Best Algorithm by Objective
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Primary method selection and evaluation metric recommended for each analytical goal.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Analytical Objective</th>
                  <th className="py-3 px-4">Best Method</th>
                  <th className="py-3 px-4">Runner-Up</th>
                  <th className="py-3 px-4">Success Metric</th>
                  <th className="py-3 px-4">Selection Rationale</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {analysis.bestAlgorithmByObjective.map((row, i) => (
                  <tr key={i} className="align-top">
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      {row.objective}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-blue-700">
                      {row.bestAlgorithm}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{row.runnerUp}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-700">
                      {row.keySuccessMetric}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 leading-relaxed max-w-md">
                      {row.selectionRationale}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section: Ranked Algorithm Recommendations */}
      <section className="space-y-5">
        <div>
          <h3 className="text-xl font-bold text-slate-900">
            Ranked Algorithm Recommendations
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Suitability ranking, technical assumptions, preprocessing requirements, and expected outputs.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 print-break-inside-avoid">
          <h4 className="text-sm font-semibold text-slate-900 mb-4">
            Suitability Score Comparison
          </h4>
          <AlgorithmSuitabilityChart recommendations={analysis.rankedAlgorithms} />
        </div>

        <div className="space-y-4">
          {analysis.rankedAlgorithms.map((algo) => (
            <div
              key={`${algo.rank}-${algo.algorithmName}`}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 print-break-inside-avoid"
            >
              <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <span className="font-mono text-xs font-semibold text-blue-700 mr-2 tabular-nums">
                    Rank {String(algo.rank).padStart(2, '0')}
                  </span>
                  <h4 className="inline text-base font-bold text-slate-900">
                    {algo.algorithmName}
                  </h4>
                  <p className="mt-1 text-xs text-slate-500">
                    {algo.category} · Objective: {algo.targetObjective}
                  </p>
                </div>
                <div className="text-sm font-mono tabular-nums font-bold text-slate-900 shrink-0">
                  Suitability: {algo.suitabilityScore}/100
                </div>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">
                {algo.whyItFits}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 pt-2">
                <div>
                  <h5 className="text-xs font-semibold text-slate-900 mb-2">
                    Assumptions
                  </h5>
                  <ul className="space-y-1 text-xs text-slate-600 leading-relaxed">
                    {algo.assumptions.map((a, i) => (
                      <li key={i}>· {a}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h5 className="text-xs font-semibold text-slate-900 mb-2">
                    Preprocessing Required
                  </h5>
                  <ul className="space-y-1 text-xs text-slate-600 leading-relaxed">
                    {algo.preprocessingRequirements.map((p, i) => (
                      <li key={i}>· {p}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h5 className="text-xs font-semibold text-slate-900 mb-2">
                    Strengths & Limitations
                  </h5>
                  <ul className="space-y-1 text-xs text-slate-600 leading-relaxed">
                    {algo.strengths.map((s, i) => (
                      <li key={`s-${i}`} className="text-emerald-800">
                        + {s}
                      </li>
                    ))}
                    {algo.limitations.map((l, i) => (
                      <li key={`l-${i}`} className="text-amber-800">
                        − {l}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h5 className="text-xs font-semibold text-slate-900 mb-2">
                    Expected Outputs
                  </h5>
                  <ul className="space-y-1 text-xs text-slate-600 leading-relaxed">
                    {algo.expectedOutputs.map((o, i) => (
                      <li key={i}>· {o}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section: Statistical Techniques & Business Applications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 print-break-inside-avoid">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Statistical Techniques
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Diagnostic tests and inferential statistics matched to dataset columns.
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {analysis.statisticalTechniques.map((tech, i) => (
              <div key={i} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                <h4 className="text-sm font-semibold text-slate-900">
                  {tech.techniqueName}
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {tech.purpose}
                </p>
                <p className="text-xs text-slate-500">
                  <span className="font-medium text-slate-700">Columns: </span>
                  <span className="font-mono">
                    {tech.applicableColumns.join(', ')}
                  </span>
                </p>
                <p className="text-xs text-blue-800">
                  Insight: {tech.insightUnlocked}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 print-break-inside-avoid">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Business Applications
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Practical venture, operational, and commercial decisions supported.
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {analysis.businessApplications.map((app, i) => (
              <div key={i} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                <h4 className="text-sm font-semibold text-slate-900">
                  {app.applicationTitle}
                </h4>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {app.stakeholderValue}
                </p>
                <p className="text-xs text-slate-600">
                  <span className="font-medium text-slate-800">Decision: </span>
                  {app.decisionSupported}
                </p>
                <p className="text-xs text-slate-500 font-mono">
                  Signals: {app.requiredSignals.join(', ')}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Section: Expected Outcomes, Limitations, Suggested Next Steps */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6 print-break-inside-avoid">
          <h3 className="text-base font-bold text-slate-900 mb-3">
            Expected Outcomes
          </h3>
          <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
            {analysis.expectedOutcomes.map((item, i) => (
              <li key={i}>· {item}</li>
            ))}
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 print-break-inside-avoid">
          <h3 className="text-base font-bold text-slate-900 mb-3">
            Limitations
          </h3>
          <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
            {analysis.limitations.map((item, i) => (
              <li key={i}>· {item}</li>
            ))}
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 print-break-inside-avoid">
          <h3 className="text-base font-bold text-slate-900 mb-3">
            Suggested Next Steps
          </h3>
          <ol className="space-y-2 text-xs text-slate-700 leading-relaxed">
            {analysis.suggestedNextSteps.map((step, i) => (
              <li key={i} className="flex gap-2">
                <span className="font-mono font-semibold text-blue-700 tabular-nums shrink-0">
                  {String(i + 1).padStart(2, '0')}.
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* Explicit Advisory Disclaimer */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 text-xs text-slate-600">
        <strong className="text-slate-800">Methodology Notice: </strong>
        {analysis.advisoryDisclaimer}
      </div>
    </div>
  );
}
