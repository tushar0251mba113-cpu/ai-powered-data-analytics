import { jsPDF } from 'jspdf';
import type { AdvisorAnalysis, DatasetProfile } from '../types/analytics';

export function exportAnalysisPdf(
  profile: DatasetProfile,
  analysis: AdvisorAnalysis | null
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed = 24) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  const addHeading = (text: string, size = 14) => {
    ensureSpace(34);
    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(size);
    doc.setTextColor(15, 23, 42);
    doc.text(text, margin, y);
    y += 8;
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  const addSubheading = (text: string) => {
    ensureSpace(22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(29, 78, 216);
    doc.text(text, margin, y);
    y += 15;
  };

  const addParagraph = (text: string, size = 9.5, boldPrefix?: string) => {
    doc.setFontSize(size);
    doc.setTextColor(51, 65, 85);
    const fullText = boldPrefix ? `${boldPrefix}: ${text}` : text;
    const lines = doc.splitTextToSize(fullText, maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(14);
      doc.setFont('helvetica', 'normal');
      doc.text(line, margin, y);
      y += 13;
    }
    y += 4;
  };

  const addBullets = (items: string[], numbered = false) => {
    items.forEach((item, idx) => {
      const prefix = numbered ? `${idx + 1}. ` : '• ';
      const lines = doc.splitTextToSize(`${prefix}${item}`, maxWidth - 10) as string[];
      lines.forEach((line, lineIdx) => {
        ensureSpace(14);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(51, 65, 85);
        doc.text(line, margin + (lineIdx === 0 ? 4 : 14), y);
        y += 13;
      });
    });
    y += 4;
  };

  // Report Cover / Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text('AI-Powered Data Analytics Advisor Report', margin, y);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Dataset: ${profile.fileName} (${profile.selectedSheet}) | Generated: ${new Date().toLocaleString()}`,
    margin,
    y
  );
  y += 20;

  // 1. Dataset Overview
  addHeading('1. Dataset Overview & Data Quality');
  addParagraph(
    `Rows: ${profile.rowCount.toLocaleString()} | Columns: ${profile.columnCount} | Completeness: ${profile.completenessPercent.toFixed(1)}% (${profile.totalMissingCells.toLocaleString()} missing cells) | Duplicate Rows: ${profile.duplicateRowCount} (${profile.duplicateRowPercent.toFixed(1)}%)`
  );
  addParagraph(
    `Column Types — Numeric: ${profile.typeBreakdown.numeric}, Categorical: ${profile.typeBreakdown.categorical}, Date: ${profile.typeBreakdown.date}, Boolean: ${profile.typeBreakdown.boolean}, Identifier: ${profile.typeBreakdown.identifier}, Text: ${profile.typeBreakdown.text}, Empty: ${profile.typeBreakdown.empty}`
  );

  if (profile.qualityIssues.length > 0) {
    addSubheading('Key Data Quality Observations');
    addBullets(profile.qualityIssues);
  } else {
    addParagraph('No missing values, duplicates, or severe structural anomalies were detected.');
  }

  // 2. Column Statistics Summary
  addHeading('2. Column Statistical Profile');
  for (const col of profile.columns) {
    ensureSpace(32);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `${col.name} (${col.inferredType}) — Missing: ${col.missingCount} (${col.missingPercent}%), Unique: ${col.uniqueCount}`,
      margin,
      y
    );
    y += 13;

    if (col.numericStats) {
      const ns = col.numericStats;
      addParagraph(
        `Min: ${ns.min} | Max: ${ns.max} | Mean: ${ns.mean} | Median: ${ns.median} | StdDev: ${ns.stdDev} | Q1: ${ns.q1} | Q3: ${ns.q3} | Outliers (IQR): ${ns.outlierCount}`,
        8.5
      );
    } else if (col.dateStats) {
      addParagraph(
        `Range: ${col.dateStats.earliest} to ${col.dateStats.latest} (${col.dateStats.spanDays} days, ${col.dateStats.granularityHint})`,
        8.5
      );
    } else if (col.topFrequencies && col.topFrequencies.length > 0) {
      const topStr = col.topFrequencies
        .slice(0, 4)
        .map((f) => `${f.value} (${f.count})`)
        .join(', ');
      addParagraph(`Top values: ${topStr}`, 8.5);
    }
  }

  if (analysis) {
    // 3. Domain & Data Sufficiency
    addHeading('3. Analytical Readiness & Data Sufficiency');
    addParagraph(analysis.datasetDomainSummary);
    addParagraph(
      analysis.dataSufficiency.targetVariableFindings,
      9.5,
      'Target Variable Assessment'
    );
    addParagraph(
      analysis.dataSufficiency.sampleSizeAndPowerAssessment,
      9.5,
      'Sample Size & Power'
    );
    addParagraph(analysis.dataSufficiency.verdictSummary, 9.5, 'Overall Verdict');

    // 4. Business Objectives
    addHeading('4. Identified Business Objectives');
    analysis.businessObjectives.forEach((obj, i) => {
      addSubheading(`${i + 1}. ${obj.objectiveTitle} (${obj.feasibilityLevel} Feasibility)`);
      addParagraph(obj.description);
      addParagraph(
        `Task: ${obj.analyticalTaskType} | Candidate Target: ${obj.candidateTargetVariable} | Features: ${obj.candidateInputFeatures.join(', ')}`,
        9
      );
    });

    // 5. Best Algorithm by Objective
    addHeading('5. Best Algorithm by Objective');
    analysis.bestAlgorithmByObjective.forEach((row) => {
      addSubheading(`${row.objective} -> ${row.bestAlgorithm}`);
      addParagraph(
        `Runner-Up: ${row.runnerUp} | Key Metric: ${row.keySuccessMetric}`,
        9
      );
      addParagraph(row.selectionRationale, 9.5);
    });

    // 6. Ranked Algorithm Recommendations
    addHeading('6. Ranked Algorithm Recommendations');
    analysis.rankedAlgorithms.forEach((algo) => {
      addSubheading(
        `Rank ${algo.rank}: ${algo.algorithmName} (${algo.category}) — Score ${algo.suitabilityScore}/100`
      );
      addParagraph(algo.whyItFits, 9.5, 'Why It Fits');
      if (algo.assumptions.length > 0) {
        addParagraph(algo.assumptions.join('; '), 9, 'Assumptions');
      }
      if (algo.preprocessingRequirements.length > 0) {
        addParagraph(
          algo.preprocessingRequirements.join('; '),
          9,
          'Preprocessing Required'
        );
      }
      if (algo.strengths.length > 0) {
        addParagraph(algo.strengths.join('; '), 9, 'Strengths');
      }
      if (algo.limitations.length > 0) {
        addParagraph(algo.limitations.join('; '), 9, 'Limitations');
      }
      if (algo.expectedOutputs.length > 0) {
        addParagraph(algo.expectedOutputs.join('; '), 9, 'Expected Outputs');
      }
    });

    // 7. Statistical Techniques
    addHeading('7. Recommended Statistical Techniques');
    analysis.statisticalTechniques.forEach((tech) => {
      addSubheading(tech.techniqueName);
      addParagraph(
        `${tech.purpose} Applicable columns: ${tech.applicableColumns.join(', ')}. Insight: ${tech.insightUnlocked}`
      );
    });

    // 8. Business Applications
    addHeading('8. Practical Business Applications');
    analysis.businessApplications.forEach((app) => {
      addSubheading(app.applicationTitle);
      addParagraph(app.stakeholderValue);
      addParagraph(app.decisionSupported, 9, 'Decision Supported');
    });

    // 9. Expected Outcomes, Limitations & Next Steps
    addHeading('9. Expected Outcomes, Limitations & Suggested Next Steps');
    addSubheading('Expected Outcomes');
    addBullets(analysis.expectedOutcomes);
    addSubheading('Limitations');
    addBullets(analysis.limitations);
    addSubheading('Suggested Next Steps');
    addBullets(analysis.suggestedNextSteps, true);

    addParagraph(analysis.advisoryDisclaimer, 8.5, 'Methodology Notice');
  }

  const cleanBase = profile.fileName.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`${cleanBase}_analytics_advisory_report.pdf`);
}
