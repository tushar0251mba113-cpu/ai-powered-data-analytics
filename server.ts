import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import type {
  AdvisorAnalysis,
  SanitizedDatasetPayload,
} from './src/types/analytics.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_ID = 'gemini-4-hydrogen';

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const ADVISOR_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    datasetDomainSummary: {
      type: Type.STRING,
      description:
        'Concise summary of what this dataset appears to represent, its structure, and overall analytical readiness.',
    },
    dataSufficiency: {
      type: Type.OBJECT,
      properties: {
        hasReliableTarget: { type: Type.BOOLEAN },
        isSufficientForPredictiveModeling: { type: Type.BOOLEAN },
        verdictSummary: { type: Type.STRING },
        targetVariableFindings: { type: Type.STRING },
        sampleSizeAndPowerAssessment: { type: Type.STRING },
      },
      required: [
        'hasReliableTarget',
        'isSufficientForPredictiveModeling',
        'verdictSummary',
        'targetVariableFindings',
        'sampleSizeAndPowerAssessment',
      ],
    },
    businessObjectives: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          objectiveTitle: { type: Type.STRING },
          description: { type: Type.STRING },
          analyticalTaskType: { type: Type.STRING },
          candidateTargetVariable: { type: Type.STRING },
          candidateInputFeatures: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          feasibilityLevel: { type: Type.STRING },
          feasibilityNote: { type: Type.STRING },
        },
        required: [
          'objectiveTitle',
          'description',
          'analyticalTaskType',
          'candidateTargetVariable',
          'candidateInputFeatures',
          'feasibilityLevel',
          'feasibilityNote',
        ],
      },
    },
    rankedAlgorithms: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          rank: { type: Type.INTEGER },
          algorithmName: { type: Type.STRING },
          category: { type: Type.STRING },
          targetObjective: { type: Type.STRING },
          suitabilityScore: { type: Type.NUMBER },
          whyItFits: { type: Type.STRING },
          assumptions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          preprocessingRequirements: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          strengths: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          limitations: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          expectedOutputs: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          'rank',
          'algorithmName',
          'category',
          'targetObjective',
          'suitabilityScore',
          'whyItFits',
          'assumptions',
          'preprocessingRequirements',
          'strengths',
          'limitations',
          'expectedOutputs',
        ],
      },
    },
    bestAlgorithmByObjective: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          objective: { type: Type.STRING },
          bestAlgorithm: { type: Type.STRING },
          runnerUp: { type: Type.STRING },
          selectionRationale: { type: Type.STRING },
          keySuccessMetric: { type: Type.STRING },
        },
        required: [
          'objective',
          'bestAlgorithm',
          'runnerUp',
          'selectionRationale',
          'keySuccessMetric',
        ],
      },
    },
    statisticalTechniques: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          techniqueName: { type: Type.STRING },
          purpose: { type: Type.STRING },
          applicableColumns: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          insightUnlocked: { type: Type.STRING },
        },
        required: [
          'techniqueName',
          'purpose',
          'applicableColumns',
          'insightUnlocked',
        ],
      },
    },
    businessApplications: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          applicationTitle: { type: Type.STRING },
          stakeholderValue: { type: Type.STRING },
          decisionSupported: { type: Type.STRING },
          requiredSignals: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          'applicationTitle',
          'stakeholderValue',
          'decisionSupported',
          'requiredSignals',
        ],
      },
    },
    expectedOutcomes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    limitations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    suggestedNextSteps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    advisoryDisclaimer: {
      type: Type.STRING,
    },
  },
  required: [
    'datasetDomainSummary',
    'dataSufficiency',
    'businessObjectives',
    'rankedAlgorithms',
    'bestAlgorithmByObjective',
    'statisticalTechniques',
    'businessApplications',
    'expectedOutcomes',
    'limitations',
    'suggestedNextSteps',
    'advisoryDisclaimer',
  ],
};

function isValidPayload(body: unknown): body is SanitizedDatasetPayload {
  if (!body || typeof body !== 'object') return false;
  const candidate = body as Partial<SanitizedDatasetPayload>;
  if (typeof candidate.fileName !== 'string' || !candidate.fileName.trim()) {
    return false;
  }
  if (typeof candidate.rowCount !== 'number' || candidate.rowCount <= 0) {
    return false;
  }
  if (
    typeof candidate.columnCount !== 'number' ||
    candidate.columnCount <= 0 ||
    !Array.isArray(candidate.columns) ||
    candidate.columns.length === 0
  ) {
    return false;
  }
  return true;
}

function validateAndNormalizeAnalysis(raw: unknown): AdvisorAnalysis {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Model response was not a valid JSON object.');
  }
  const data = raw as Partial<AdvisorAnalysis>;

  if (
    typeof data.datasetDomainSummary !== 'string' ||
    !data.dataSufficiency ||
    typeof data.dataSufficiency.verdictSummary !== 'string' ||
    !Array.isArray(data.businessObjectives) ||
    !Array.isArray(data.rankedAlgorithms) ||
    !Array.isArray(data.bestAlgorithmByObjective) ||
    !Array.isArray(data.statisticalTechniques) ||
    !Array.isArray(data.businessApplications) ||
    !Array.isArray(data.expectedOutcomes) ||
    !Array.isArray(data.limitations) ||
    !Array.isArray(data.suggestedNextSteps)
  ) {
    throw new Error(
      'Model response was missing required analytical advisory sections.'
    );
  }

  const normalizedAlgorithms = data.rankedAlgorithms
    .map((item, idx) => ({
      rank: typeof item.rank === 'number' ? item.rank : idx + 1,
      algorithmName: String(item.algorithmName || 'Unspecified Method'),
      category: String(item.category || 'General Analytics'),
      targetObjective: String(item.targetObjective || 'Exploratory Analysis'),
      suitabilityScore: Math.max(
        0,
        Math.min(100, Math.round(Number(item.suitabilityScore) || 0))
      ),
      whyItFits: String(item.whyItFits || ''),
      assumptions: Array.isArray(item.assumptions)
        ? item.assumptions.map(String)
        : [],
      preprocessingRequirements: Array.isArray(item.preprocessingRequirements)
        ? item.preprocessingRequirements.map(String)
        : [],
      strengths: Array.isArray(item.strengths) ? item.strengths.map(String) : [],
      limitations: Array.isArray(item.limitations)
        ? item.limitations.map(String)
        : [],
      expectedOutputs: Array.isArray(item.expectedOutputs)
        ? item.expectedOutputs.map(String)
        : [],
    }))
    .sort((a, b) => b.suitabilityScore - a.suitabilityScore)
    .map((item, idx) => ({ ...item, rank: idx + 1 }));

  const normalizedObjectives = data.businessObjectives.map((obj) => {
    const rawFeas = String(obj.feasibilityLevel || 'Moderate');
    const feasibilityLevel: 'High' | 'Moderate' | 'Low' =
      rawFeas === 'High' || rawFeas === 'Low' ? rawFeas : 'Moderate';
    return {
      objectiveTitle: String(obj.objectiveTitle || 'Analytical Objective'),
      description: String(obj.description || ''),
      analyticalTaskType: String(obj.analyticalTaskType || 'Exploratory'),
      candidateTargetVariable: String(
        obj.candidateTargetVariable || 'None (Unsupervised)'
      ),
      candidateInputFeatures: Array.isArray(obj.candidateInputFeatures)
        ? obj.candidateInputFeatures.map(String)
        : [],
      feasibilityLevel,
      feasibilityNote: String(obj.feasibilityNote || ''),
    };
  });

  return {
    datasetDomainSummary: data.datasetDomainSummary,
    dataSufficiency: {
      hasReliableTarget: Boolean(data.dataSufficiency.hasReliableTarget),
      isSufficientForPredictiveModeling: Boolean(
        data.dataSufficiency.isSufficientForPredictiveModeling
      ),
      verdictSummary: String(data.dataSufficiency.verdictSummary),
      targetVariableFindings: String(
        data.dataSufficiency.targetVariableFindings || ''
      ),
      sampleSizeAndPowerAssessment: String(
        data.dataSufficiency.sampleSizeAndPowerAssessment || ''
      ),
    },
    businessObjectives: normalizedObjectives,
    rankedAlgorithms: normalizedAlgorithms,
    bestAlgorithmByObjective: data.bestAlgorithmByObjective.map((m) => ({
      objective: String(m.objective || ''),
      bestAlgorithm: String(m.bestAlgorithm || ''),
      runnerUp: String(m.runnerUp || 'None'),
      selectionRationale: String(m.selectionRationale || ''),
      keySuccessMetric: String(m.keySuccessMetric || ''),
    })),
    statisticalTechniques: data.statisticalTechniques.map((s) => ({
      techniqueName: String(s.techniqueName || ''),
      purpose: String(s.purpose || ''),
      applicableColumns: Array.isArray(s.applicableColumns)
        ? s.applicableColumns.map(String)
        : [],
      insightUnlocked: String(s.insightUnlocked || ''),
    })),
    businessApplications: data.businessApplications.map((b) => ({
      applicationTitle: String(b.applicationTitle || ''),
      stakeholderValue: String(b.stakeholderValue || ''),
      decisionSupported: String(b.decisionSupported || ''),
      requiredSignals: Array.isArray(b.requiredSignals)
        ? b.requiredSignals.map(String)
        : [],
    })),
    expectedOutcomes: data.expectedOutcomes.map(String),
    limitations: data.limitations.map(String),
    suggestedNextSteps: data.suggestedNextSteps.map(String),
    advisoryDisclaimer:
      typeof data.advisoryDisclaimer === 'string' && data.advisoryDisclaimer.trim()
        ? data.advisoryDisclaimer
        : 'Advisory notice: Recommendations are derived strictly from dataset structure and summary statistics. No machine learning models were trained, fitted, or evaluated on your data.',
  };
}

function formatGeminiError(error: unknown): { status: number; message: string } {
  const errObj = error as { status?: number; message?: string };
  let rawMsg = errObj?.message || 'Unexpected error calling Gemini API.';
  let status = typeof errObj?.status === 'number' ? errObj.status : 500;

  // Extract clean message if the SDK embedded JSON inside error.message
  if (rawMsg.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMsg) as {
        error?: { code?: number; message?: string };
      };
      if (parsed?.error?.message) {
        rawMsg = parsed.error.message;
      }
      if (typeof parsed?.error?.code === 'number') {
        status = parsed.error.code;
      }
    } catch {
      // Keep original message
    }
  }

  if (
    rawMsg.includes('API_KEY_INVALID') ||
    rawMsg.includes('PERMISSION_DENIED') ||
    status === 403
  ) {
    return {
      status: 403,
      message:
        'Gemini API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (rawMsg.includes('RESOURCE_EXHAUSTED') || status === 429) {
    return {
      status: 429,
      message:
        'Gemini API quota limit reached. Please wait briefly and try again, or check your quota in Settings > Secrets.',
    };
  }
  if (status === 503 || rawMsg.includes('UNAVAILABLE') || rawMsg.includes('high demand')) {
    return {
      status: 503,
      message:
        'The AI model is temporarily busy due to high demand. Please retry in a few seconds.',
    };
  }
  if (rawMsg.includes('GEMINI_API_KEY is not configured')) {
    return { status: 500, message: rawMsg };
  }
  return { status: status >= 400 && status < 600 ? status : 500, message: rawMsg };
}

function isRetryableGeminiError(error: unknown): boolean {
  const errObj = error as { status?: number; message?: string };
  const msg = errObj?.message || '';
  const status = errObj?.status;
  return (
    status === 503 ||
    status === 429 ||
    msg.includes('"code":503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand')
  );
}

async function generateWithRetry(
  ai: GoogleGenAI,
  userPrompt: string,
  systemInstruction: string,
  maxRetries = 2
) {
  let attempt = 0;
  while (true) {
    try {
      return await ai.models.generateContent({
        model: MODEL_ID,
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: ADVISOR_RESPONSE_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        },
      });
    } catch (err) {
      if (attempt >= maxRetries || !isRetryableGeminiError(err)) {
        throw err;
      }
      const delayMs = 1200 * Math.pow(2, attempt);
      attempt++;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'data-analytics-advisor' });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    if (!isValidPayload(req.body)) {
      res.status(400).json({
        error:
          'Invalid dataset profile payload. Please upload a non-empty dataset with at least one column and row.',
      });
      return;
    }

    const profile = req.body;

    try {
      const ai = createGeminiClient();

      const systemInstruction = `You are a Principal Data Scientist, Applied Statistician, and Entrepreneurship Analytics Advisor.
Your job is to evaluate a computed, anonymized statistical dataset profile and deliver rigorous, dataset-grounded analytical recommendations.

CRITICAL RULES:
1. Ground every recommendation strictly in the exact columns, row count, data types, distributions, missingness, outliers, and cardinality present in the provided profile. Never invent column names that do not exist in the profile.
2. Do NOT restrict yourself to a fixed list of algorithms. Consider all appropriate analytical paradigms—including regression (linear, ridge/lasso, GAM, quantile, gradient boosted trees, random forest, SVR), classification (logistic regression, gradient boosting, random forest, SVM, calibrated Naive Bayes, neural tabular), clustering/segmentation (k-means, k-prototypes for mixed types, GMM, HDBSCAN/DBSCAN, hierarchical), time-series forecasting (ARIMA/SARIMAX, Prophet, Exponential Smoothing/ETS, LightGBM lag features), anomaly detection (Isolation Forest, Local Outlier Factor, Mahalanobis/Robust PCA, One-Class SVM), association analysis (Apriori, FP-Growth), dimensionality reduction (PCA, UMAP, MCA, Factor Analysis), survival analysis (Cox Proportional Hazards, Kaplan-Meier), causal/uplift modeling, or text analytics—but ONLY recommend methods that are genuinely justified by this dataset's structure and sample size.
3. Explicitly evaluate whether a reliable supervised target variable exists and whether sample size / data quality is sufficient. If no reliable target variable exists, or if rows are too few (e.g., < 30 rows for complex ML) or columns are mostly identifiers/empty, clearly state this in dataSufficiency and prioritize exploratory statistics, clustering, anomaly detection, or data collection steps over complex predictive models.
4. NEVER claim that models were trained, fitted, cross-validated, or evaluated. Be explicit that this is a pre-modeling feasibility and methodology advisory.
5. Keep suitabilityScore realistic (0-100) and differentiated across ranked algorithms. Rank algorithms from highest to lowest suitabilityScore.
6. Provide actionable, plain-English entrepreneurship and business decision applications tailored to the apparent domain of the columns.
7. Output strictly valid JSON adhering to the provided schema.`;

      const userPrompt = `Analyze this computed, privacy-sanitized dataset profile and produce a structured analytical advisory report:

${JSON.stringify(profile, null, 2)}`;

      const response = await generateWithRetry(ai, userPrompt, systemInstruction);

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          error: 'Gemini returned an empty response. Please try analyzing again.',
        });
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(502).json({
          error:
            'Unable to parse structured JSON from the AI response. Please try again.',
        });
        return;
      }

      const validated = validateAndNormalizeAnalysis(parsed);
      res.json({ analysis: validated });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `AI-Powered Data Analytics Advisor listening on http://localhost:${PORT}`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
