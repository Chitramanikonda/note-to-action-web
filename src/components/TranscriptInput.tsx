import { ArrowRight, Loader2, Trash2 } from 'lucide-react';
import { SAMPLE_TRANSCRIPTS } from '../data/samples';

interface TranscriptInputProps {
  transcript: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isLoading: boolean;
  validationError: string | null;
}

export function TranscriptInput({
  transcript,
  onChange,
  onSubmit,
  isLoading,
  validationError,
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

  return (
    <section
      aria-label="Transcript input"
      className="rounded-2xl border border-[#E5E2D9] bg-white p-5 shadow-[0_1px_2px_rgba(31,36,29,0.03)] sm:p-7"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="transcript-textarea"
          className="text-base font-semibold text-[#1F241D]"
        >
          Paste your transcript or notes
        </label>

        {transcript.length > 0 && (
          <button
            type="button"
            onClick={() => onChange('')}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#6B7366] transition-colors hover:bg-[#F3F1EA] hover:text-[#1F241D] disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58694B]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear notes
          </button>
        )}
      </div>

      {/* Try a Sample presets */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-medium text-[#6B7366]">
          Try a sample:
        </span>
        {SAMPLE_TRANSCRIPTS.map((sample) => (
          <button
            key={sample.id}
            type="button"
            disabled={isLoading}
            onClick={() => onChange(sample.transcript)}
            className="rounded-lg border border-[#E2DFD5] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#3D4638] transition-colors hover:border-[#CDD7C4] hover:bg-[#EEF2EA] hover:text-[#2D3826] disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58694B]"
          >
            {sample.label}
          </button>
        ))}
      </div>

      <textarea
        id="transcript-textarea"
        value={transcript}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={isLoading}
        rows={7}
        placeholder="Paste a messy meeting transcript, voice memo, or household check-in here...&#10;&#10;Example: “Alex, can you call the plumber before 9 AM tomorrow? Maya will drop off Leo's field trip slip by 3 PM.”"
        aria-invalid={validationError ? 'true' : 'false'}
        aria-describedby={validationError ? 'transcript-validation-error' : undefined}
        className={`w-full resize-y rounded-xl border bg-[#FAF9F6] px-4 py-3.5 text-[15px] leading-relaxed text-[#1F241D] transition-colors placeholder:text-[#8E9589] focus:bg-white focus:outline-none focus:ring-3 disabled:cursor-not-allowed disabled:opacity-70 ${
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

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-[#6B7366] tabular-nums">
          {wordCount > 0 ? (
            <>
              {wordCount} {wordCount === 1 ? 'word' : 'words'}
              <span className="mx-2 text-[#C8C4B8]" aria-hidden="true">
                ·
              </span>
              <span className="hidden sm:inline">Press ⌘/Ctrl + Enter to extract</span>
              <span className="sm:hidden">Ready to extract</span>
            </>
          ) : (
            'Paste any raw conversation or select a sample above'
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
              <span>Extract Action Items</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </section>
  );
}
