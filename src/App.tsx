import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckSquare, RefreshCw, SlidersHorizontal } from 'lucide-react';
import type { AppSettings, ExtractionResult, TaskFilter, TaskItem } from './types';
import {
  DEFAULT_SETTINGS,
  SAMPLE_PREVIEW_RESULT,
  SAMPLE_TRANSCRIPTS,
  SETTINGS_STORAGE_KEY,
} from './data/samples';
import { extractTasksFromWebhook, WebhookRequestError } from './utils/webhook';
import { sortTasks } from './utils/tasks';
import { SettingsPanel } from './components/SettingsPanel';
import { TranscriptInput } from './components/TranscriptInput';
import { ResultsSection } from './components/ResultsSection';
import { WorkflowSteps } from './components/WorkflowSteps';

function loadSavedSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      webhookUrl:
        typeof parsed.webhookUrl === 'string' && parsed.webhookUrl.trim()
          ? parsed.webhookUrl
          : DEFAULT_SETTINGS.webhookUrl,
      sheetUrl:
        typeof parsed.sheetUrl === 'string'
          ? parsed.sheetUrl
          : DEFAULT_SETTINGS.sheetUrl,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSavedSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [result, setResult] = useState<ExtractionResult | null>(null);
  const [activeFilter, setActiveFilter] = useState<TaskFilter>('all');
  const [isTranscriptCollapsed, setIsTranscriptCollapsed] = useState(false);
  const [hasManualEdits, setHasManualEdits] = useState(false);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors in restricted frames
    }
  }, [settings]);

  // Optional deterministic demo mode via ?demo=1 query parameter
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === '1') {
      setTranscript(SAMPLE_TRANSCRIPTS[0].transcript);
      setResult({
        summary: SAMPLE_PREVIEW_RESULT.summary,
        tasks: sortTasks(SAMPLE_PREVIEW_RESULT.tasks),
      });
      setIsTranscriptCollapsed(true);
    }
  }, []);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const scrollToResults = () => {
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Wait two animation frames so collapsed transcript height settles before scrolling
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      });
    });
  };

  const handleTranscriptChange = (next: string) => {
    setTranscript(next);
    if (validationError && next.trim()) {
      setValidationError(null);
    }
    if (confirmReplaceOpen) {
      setConfirmReplaceOpen(false);
    }
  };

  const runExtraction = async () => {
    setValidationError(null);
    setRequestError(null);
    setConfirmReplaceOpen(false);
    setIsLoading(true);

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const extracted = await extractTasksFromWebhook(
        transcript,
        settings,
        controller.signal
      );
      setResult(extracted);
      setActiveFilter('all');
      setHasManualEdits(false);
      setIsTranscriptCollapsed(true);
      scrollToResults();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      // Keep transcript expanded and do not auto-scroll on extraction failure
      setIsTranscriptCollapsed(false);
      if (err instanceof WebhookRequestError) {
        if (err.kind === 'validation') {
          setValidationError(err.message);
        } else {
          setRequestError(err.message);
        }
      } else {
        setRequestError(
          'Something went wrong while contacting the webhook. Please try again.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleExtract = () => {
    if (!transcript.trim()) {
      setValidationError(
        'Please paste a meeting or household transcript, or try one of the samples above.'
      );
      return;
    }

    if (result && hasManualEdits) {
      setConfirmReplaceOpen(true);
      return;
    }

    void runExtraction();
  };

  const handleToggleComplete = (taskId: string) => {
    setResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        tasks: prev.tasks.map((task) =>
          task.id === taskId ? { ...task, completed: !task.completed } : task
        ),
      };
    });
    setHasManualEdits(true);
  };

  const handleUpdateTask = (updatedTask: TaskItem) => {
    setResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        tasks: prev.tasks.map((task) =>
          task.id === updatedTask.id ? updatedTask : task
        ),
      };
    });
    setHasManualEdits(true);
  };

  const handleLoadPreviewSample = () => {
    setRequestError(null);
    setValidationError(null);
    setConfirmReplaceOpen(false);
    if (!transcript.trim()) {
      setTranscript(SAMPLE_TRANSCRIPTS[0].transcript);
    }
    setResult({
      summary: SAMPLE_PREVIEW_RESULT.summary,
      tasks: sortTasks(SAMPLE_PREVIEW_RESULT.tasks),
    });
    setActiveFilter('all');
    setHasManualEdits(false);
    setIsTranscriptCollapsed(true);
    scrollToResults();
  };

  const handleResetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1F241D]">
      <div className="mx-auto max-w-[920px] px-5 pt-6 pb-14 sm:px-8 sm:pt-7">
        {/* Clean, clutter-free Header preserving logo, app name, and Settings button */}
        <header className="flex items-center justify-between gap-4 border-b border-[#EAE7DF] pb-4">
          <a
            href="#top"
            className="inline-flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#58694B]"
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#58694B] text-white shadow-[0_1px_2px_rgba(45,56,38,0.16)]"
            >
              <CheckSquare className="h-[18px] w-[18px] stroke-[2.2]" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-[#1F241D] whitespace-nowrap">
              Note to Action
            </span>
          </a>

          <button
            type="button"
            aria-expanded={settingsOpen}
            aria-controls="webhook-settings-panel"
            onClick={() => setSettingsOpen((prev) => !prev)}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58694B] ${
              settingsOpen
                ? 'border-[#C8D4BE] bg-[#EEF2EA] text-[#3B4A31]'
                : 'border-[#E2DFD5] bg-white text-[#464E42] hover:border-[#D0CCC0] hover:text-[#1F241D]'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>Settings</span>
          </button>
        </header>

        <main id="top">
          {/* Collapsible Settings Panel */}
          {settingsOpen && (
            <div className="mt-6">
              <SettingsPanel
                settings={settings}
                onChange={setSettings}
                onReset={handleResetSettings}
                onClose={() => setSettingsOpen(false)}
              />
            </div>
          )}

          {/* Compact Centered Hero Section */}
          <section
            aria-labelledby="hero-heading"
            className="mx-auto max-w-[640px] pt-7 pb-6 text-center sm:pt-8 sm:pb-7"
          >
            <h1
              id="hero-heading"
              className="font-display text-[1.95rem] font-bold tracking-[-0.025em] leading-[1.15] text-[#1F241D] text-balance sm:text-[2.45rem]"
            >
              Less remembering. More doing.
            </h1>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#555E51] text-balance sm:text-[16px]">
              Turn everyday conversations into clear tasks, deadlines and
              responsibilities. Never let an important action slip through the
              cracks.
            </p>
          </section>

          {/* Three-Step Visual Workflow */}
          <WorkflowSteps />

          {/* Primary Transcript Input (auto-collapses after successful extraction) */}
          <TranscriptInput
            transcript={transcript}
            onChange={handleTranscriptChange}
            onSubmit={handleExtract}
            isLoading={isLoading}
            validationError={validationError}
            hasResults={Boolean(result)}
            isCollapsed={isTranscriptCollapsed}
            onToggleCollapse={() => setIsTranscriptCollapsed((prev) => !prev)}
            confirmReplaceOpen={confirmReplaceOpen}
            onConfirmReplace={() => void runExtraction()}
            onCancelReplace={() => setConfirmReplaceOpen(false)}
          />

          {/* Friendly Error Banner */}
          {requestError && (
            <div
              role="alert"
              className="mt-6 rounded-2xl border border-[#F0CEC3] bg-[#FCF4F1] p-5 sm:p-6"
            >
              <div className="flex items-start gap-3.5">
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#B84A32]"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-semibold text-[#8C3320]">
                    We couldn’t complete the extraction
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-[#6E3427]">
                    {requestError}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void runExtraction()}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#B84A32] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#9D3C27] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B84A32]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Try Again
                    </button>
                    <button
                      type="button"
                      onClick={() => setSettingsOpen(true)}
                      className="inline-flex min-h-[38px] items-center rounded-lg border border-[#E5BFB3] bg-white px-3.5 py-2 text-xs font-medium text-[#7A3222] transition-colors hover:bg-[#FDF8F6] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B84A32]"
                    >
                      Check Webhook Settings
                    </button>
                    <button
                      type="button"
                      onClick={handleLoadPreviewSample}
                      className="inline-flex min-h-[38px] items-center rounded-lg px-3 py-2 text-xs font-medium text-[#586054] underline decoration-[#C5C2B7] underline-offset-4 transition-colors hover:text-[#1F241D] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58694B]"
                    >
                      Preview sample results
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Extracted Results Section */}
          <div ref={resultsRef} className="scroll-mt-6">
            {result && (
              <ResultsSection
                result={result}
                activeFilter={activeFilter}
                onFilterChange={setActiveFilter}
                onToggleComplete={handleToggleComplete}
                onUpdateTask={handleUpdateTask}
              />
            )}
          </div>
        </main>

        <footer className="mt-10 text-center">
          <p className="text-[15px] font-bold tracking-[0.01em] text-[#4A5346]">
            For work. For home. For everyday life.
          </p>
        </footer>
      </div>
    </div>
  );
}
