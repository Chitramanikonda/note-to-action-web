import type { ComponentType } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  FileText,
  Home,
  Loader2,
  Luggage,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { SAMPLE_TRANSCRIPTS } from '../data/samples';

const SAMPLE_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  'household-urgent': Home,
  'team-meeting': Users,
  'family-travel': Luggage,
};

interface TranscriptInputProps {
  transcript: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isLoading: boolean;
  validationError: string | null;
  hasResults: boolean;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  confirmReplaceOpen: boolean;
  onConfirmReplace: () => void;
  onCancelReplace: () => void;
}

export function TranscriptInput({
  transcript,
  onChange,
  onSubmit,
  isLoading,
  validationError,
  hasResults,
  isCollapsed,
  onToggleCollapse,
  confirmReplaceOpen,
  onConfirmReplace,
  onCancelReplace,
}: TranscriptInputProps) {
  const wordCount = transcript.trim()
    ? transcript.trim().split(/\s+/).length
    : 0;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !isLoading) {
      e.preventDefault();
      onSubmit();
    }
  };

  if (isCollapsed && hasResults) {
    return (
      <section
        aria-label="Original transcript"
        className="rounded-2xl border border-[#E5E2D9] bg-white shadow-[0_1px_3px_rgba(31,36,29,0.03)]"
      >
        <button
          type="button"
          aria-expanded="false"
          onClick={onToggleCollapse}
          className="flex w-full items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left transition-colors hover:bg-[#FAF9F6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58694B] sm:px-6"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DCE4D5] bg-[#EEF3EA] text-[#4C5E40]"
            >
              <FileText className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <span className="block font-display text-sm font-semibold text-[#1F241D]">
                Original Transcript
              </span>
              <span className="mt-0.5 block text-xs text-[#5E6759] tabular-nums">
                {wordCount} {wordCount === 1 ? 'word' : 'words'} · Click to review or
                edit your notes
              </span>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2DFD5] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#3D4638] whitespace-nowrap shrink-0">
            <span>Expand</span>
            <ChevronDown className="h-3.5 w-3.5 text-[#58694B]" aria-hidden="true" />
          </span>
        </button>
      </section>
    );
  }

  return (
    <section
      aria-label="Transcript input"
      className="rounded-2xl border border-[#E5E2D9] bg-white p-5 shadow-[0_2px_10px_rgba(31,36,29,0.035)] sm:p-6"
    >
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="transcript-textarea"
          className="font-display text-base font-semibold text-[#1F241D]"
        >
          {hasResults ? 'Original Transcript' : 'Paste your transcript or notes'}
        </label>

        <div className="flex items-center gap-2">
          {transcript.length > 0 && (
            <button
              type="button"
              onClick={() => onChange('')}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#5E6759] transition-colors hover:bg-[#F3F1EA] hover:text-[#1F241D] disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58694B]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear notes
            </button>
          )}

          {hasResults && (
            <button
              type="button"
              aria-expanded="true"
              onClick={onToggleCollapse}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2DFD5] bg-[#FAF9F6] px-2.5 py-1.5 text-xs font-medium text-[#3D4638] transition-colors hover:border-[#C9D4BF] hover:bg-[#EEF3EA] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58694B]"
            >
              <span>Collapse</span>
              <ChevronUp className="h-3.5 w-3.5 text-[#58694B]" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Try a Sample presets */}
      <div className="mb-3.5 flex flex-wrap items-center gap-2">
        <span className="mr-0.5 text-xs font-medium text-[#5E6759]">
          Try a sample:
        </span>
        {SAMPLE_TRANSCRIPTS.map((sample) => {
          const SampleIcon = SAMPLE_ICONS[sample.id];
          return (
            <button
              key={sample.id}
              type="button"
              disabled={isLoading}
              onClick={() => onChange(sample.transcript)}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#E2DFD5] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#374032] transition-colors hover:border-[#C9D4BF] hover:bg-[#EEF3EA] hover:text-[#283322] disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58694B]"
            >
              {SampleIcon && (
                <SampleIcon
                  className="h-3.5 w-3.5 shrink-0 text-[#58694B]"
                  aria-hidden="true"
                />
              )}
              <span>{sample.label}</span>
            </button>
          );
        })}
      </div>

      <textarea
        id="transcript-textarea"
        value={transcript}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={isLoading}
        rows={6}
        placeholder="Paste a messy meeting transcript / notes / household check-in here...&#10;&#10;Example: “Alex, can you call the plumber before 9 AM tomorrow? Maya will drop off Leo's field trip slip by 3 PM.”"
        aria-invalid={validationError ? 'true' : 'false'}
        aria-describedby={validationError ? 'transcript-validation-error' : undefined}
        className={`w-full resize-y rounded-xl border bg-[#FAF9F6] px-4 py-3.5 text-[15px] leading-relaxed text-[#1F241D] transition-colors placeholder:text-[#5B6457] focus:bg-white focus:outline-none focus:ring-3 disabled:cursor-not-allowed disabled:opacity-70 ${
          validationError
            ? 'border-[#D9826C] focus:border-[#B84A32] focus:ring-[#B84A32]/15'
            : 'border-[#DDD9CE] focus:border-[#58694B] focus:ring-[#58694B]/15'
        }`}
      />

      {validationError && (
        <p
          id="transcript-validation-error"
          role="alert"
          className="mt-2.5 text-sm font-medium text-[#B84A32]"
        >
          {validationError}
        </p>
      )}

      {/* Inline warning before replacing manually edited tasks */}
      {confirmReplaceOpen && (
        <div
          role="alert"
          className="mt-3.5 rounded-xl border border-[#EBD6A8] bg-[#FDF6E7] p-4"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-[#9A6316]"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#7A4E10]">
                Replace existing action items?
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#6E4D19]">
                You have edited task details or completion statuses in the current
                list. Extracting again will replace those changes.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onConfirmReplace}
                  className="inline-flex min-h-[34px] items-center justify-center rounded-lg bg-[#58694B] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#47563C] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58694B]"
                >
                  Replace &amp; Re-extract
                </button>
                <button
                  type="button"
                  onClick={onCancelReplace}
                  className="inline-flex min-h-[34px] items-center justify-center rounded-lg border border-[#E2CFA2] bg-white px-3.5 py-1.5 text-xs font-medium text-[#5C4417] transition-colors hover:bg-[#FAF6EC] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A6316]"
                >
                  Keep Current Tasks
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-[#4A5346] tabular-nums">
          {wordCount > 0 ? (
            <>
              <span className="text-xs font-medium text-[#5E6759]">
                {wordCount} {wordCount === 1 ? 'word' : 'words'}
                <span className="mx-2 text-[#C8C4B8]" aria-hidden="true">
                  ·
                </span>
                <span className="hidden sm:inline">Press ⌘/Ctrl + Enter to extract</span>
                <span className="sm:hidden">Ready to extract</span>
              </span>
            </>
          ) : (
            <span className="font-bold text-[#3D4638]">
              Paste any raw conversation or select a sample above
            </span>
          )}
        </p>

        <button
          type="button"
          onClick={onSubmit}
          disabled={isLoading}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#58694B] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(45,56,38,0.18)] transition-all hover:bg-[#47563C] active:scale-[0.99] disabled:cursor-wait disabled:bg-[#7A896E] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58694B]"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Analyzing notes &amp; matching contacts...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 stroke-[2]" aria-hidden="true" />
              <span>Extract Action Items</span>
            </>
          )}
        </button>
      </div>
    </section>
  );
}
