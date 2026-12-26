import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckSquare, RefreshCw, SlidersHorizontal } from 'lucide-react';
import type { AppSettings, ExtractionResult, TaskFilter } from './types';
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
    }
  }, []);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleTranscriptChange = (next: string) => {
    setTranscript(next);
    if (validationError && next.trim()) {
      setValidationError(null);
    }
  };

  const handleExtract = async () => {
    if (!transcript.trim()) {
      setValidationError(
        'Please paste a meeting or household transcript, or try one of the samples above.'
      );
      return;
    }

    setValidationError(null);
    setRequestError(null);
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
      window.requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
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
  };

  const handleLoadPreviewSample = () => {
    setRequestError(null);
    setValidationError(null);
    if (!transcript.trim()) {
      setTranscript(SAMPLE_TRANSCRIPTS[0].transcript);
    }
    setResult({
      summary: SAMPLE_PREVIEW_RESULT.summary,
      tasks: sortTasks(SAMPLE_PREVIEW_RESULT.tasks),
    });
    setActiveFilter('all');
  };

  const handleResetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1F241D]">
      <div className="mx-auto max-w-[960px] px-5 pt-8 pb-20 sm:px-8 sm:pt-12">
        {/* Clean, clutter-free Header with app name, one-line subtitle, and Settings toggle */}
        <header className="mb-8 flex flex-col gap-4 border-b border-[#EAE7DF] pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <span
              aria-hidden="true"
              className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#58694B] text-white shadow-[0_1px_2px_rgba(45,56,38,0.16)]"
            >
              <CheckSquare className="h-5 w-5 stroke-[2.15]" />
            </span>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#1F241D] sm:text-[1.85rem] sm:leading-tight">
                Note to Action
              </h1>
              <p className="mt-1 text-[15px] leading-relaxed text-[#586054]">
                Turn messy meeting or household notes into clear action items.
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-expanded={settingsOpen}
            aria-controls="webhook-settings-panel"
            onClick={() => setSettingsOpen((prev) => !prev)}
            className={`inline-flex min-h-[42px] self-start items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58694B] ${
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
          <SettingsPanel
            settings={settings}
            onChange={setSettings}
            onReset={handleResetSettings}
            onClose={() => setSettingsOpen(false)}
          />
        )}

        {/* Primary Transcript Input */}
        <TranscriptInput
          transcript={transcript}
          onChange={handleTranscriptChange}
          onSubmit={handleExtract}
          isLoading={isLoading}
          validationError={validationError}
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
                    onClick={handleExtract}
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
        <div ref={resultsRef}>
          {result && (
            <ResultsSection
              result={result}
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              onToggleComplete={handleToggleComplete}
            />
          )}
        </div>
        </main>
      </div>
    </div>
  );
}
