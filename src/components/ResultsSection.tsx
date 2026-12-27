import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  Copy,
  Download,
  FileJson,
  FileSpreadsheet,
} from 'lucide-react';
import type { ExtractionResult, TaskFilter, TaskItem } from '../types';
import {
  buildExportCsv,
  buildExportJson,
  computeTaskStats,
  filterTasks,
  formatTasksAsMarkdown,
} from '../utils/tasks';
import { SummaryBanner } from './SummaryBanner';
import { TaskCard } from './TaskCard';

interface ResultsSectionProps {
  result: ExtractionResult;
  activeFilter: TaskFilter;
  onFilterChange: (filter: TaskFilter) => void;
  onToggleComplete: (id: string) => void;
  onUpdateTask: (updated: TaskItem) => void;
}

type CopyFeedback =
  | { kind: 'idle' }
  | { kind: 'success'; message: string }
  | { kind: 'error'; message: string };

export function ResultsSection({
  result,
  activeFilter,
  onFilterChange,
  onToggleComplete,
  onUpdateTask,
}: ResultsSectionProps) {
  const [copyFeedback, setCopyFeedback] = useState<CopyFeedback>({ kind: 'idle' });
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  const exportMenuRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const stats = computeTaskStats(result.tasks);
  const visibleTasks = filterTasks(result.tasks, activeFilter);

  const filters: { id: TaskFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: stats.total },
    { id: 'urgent', label: 'Urgent', count: stats.urgent },
    { id: 'needs_review', label: 'Needs Review', count: stats.needsReview },
    { id: 'completed', label: 'Completed', count: stats.completed },
  ];

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!exportMenuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(event.target as Node)
      ) {
        setExportMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setExportMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [exportMenuOpen]);

  const scheduleFeedbackClear = (delayMs: number) => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopyFeedback({ kind: 'idle' });
      copyTimerRef.current = null;
    }, delayMs);
  };

  const handleCopyTaskList = async () => {
    const markdown = formatTasksAsMarkdown(result);
    let copied = false;

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(markdown);
        copied = true;
      } catch {
        copied = false;
      }
    }

    if (!copied) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = markdown;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopyFeedback({
        kind: 'success',
        message: 'Task list copied successfully!',
      });
      scheduleFeedbackClear(3000);
    } else {
      setCopyFeedback({
        kind: 'error',
        message:
          'Could not copy to clipboard. Please allow clipboard access or use Export instead.',
      });
      scheduleFeedbackClear(5000);
    }
  };

  const triggerDownload = (content: string, mimeType: string, extension: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `note-to-action-${dateStamp}.${extension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadCsv = () => {
    const csvString = buildExportCsv(result);
    triggerDownload(csvString, 'text/csv;charset=utf-8;', 'csv');
    setExportMenuOpen(false);
  };

  const handleDownloadJson = () => {
    const jsonString = buildExportJson(result);
    triggerDownload(jsonString, 'application/json;charset=utf-8;', 'json');
    setExportMenuOpen(false);
  };

  return (
    <section
      aria-label="Extracted action items"
      className="mt-8 space-y-5"
    >
      <SummaryBanner summary={result.summary} stats={stats} />

      {/* Filter Bar & Export Controls */}
      <div className="space-y-2.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="Filter action items"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#E5E2D9] bg-[#F3F1EA] p-1"
          >
            {filters.map((item) => {
              const isActive = activeFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onFilterChange(item.id)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#58694B] ${
                    isActive
                      ? 'bg-white text-[#1F241D] shadow-[0_1px_2px_rgba(31,36,29,0.08)]'
                      : 'text-[#586054] hover:text-[#1F241D]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    className={`tabular-nums ${
                      isActive ? 'text-[#58694B] font-semibold' : 'text-[#828A7D]'
                    }`}
                  >
                    {item.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyTaskList}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DFDCD2] bg-white px-3.5 py-2 text-xs font-medium text-[#2E352B] transition-colors hover:border-[#CDD7C4] hover:bg-[#F5F8F2] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58694B]"
            >
              {copyFeedback.kind === 'success' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#58694B]" aria-hidden="true" />
                  <span className="text-[#435238]">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#58694B]" aria-hidden="true" />
                  <span>Copy Task List</span>
                </>
              )}
            </button>

            {/* Compact Export Dropdown (CSV & JSON) */}
            <div ref={exportMenuRef} className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={exportMenuOpen}
                onClick={() => setExportMenuOpen((prev) => !prev)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DFDCD2] bg-white px-3.5 py-2 text-xs font-medium text-[#2E352B] transition-colors hover:border-[#C7DFEE] hover:bg-[#F4F9FD] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4480B5]"
              >
                <Download className="h-3.5 w-3.5 text-[#4480B5]" aria-hidden="true" />
                <span>Export</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#6B7366] transition-transform duration-150 ${
                    exportMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {exportMenuOpen && (
                <div
                  role="menu"
                  aria-label="Export options"
                  className="absolute right-0 z-20 mt-2 w-56 origin-top-right rounded-xl border border-[#E2DFD5] bg-white p-1.5 shadow-[0_8px_24px_rgba(31,36,29,0.09)]"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleDownloadCsv}
                    className="flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left transition-colors hover:bg-[#F4F7F1] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#58694B]"
                  >
                    <FileSpreadsheet
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#58694B]"
                      aria-hidden="true"
                    />
                    <span>
                      <span className="block text-xs font-semibold text-[#1F241D]">
                        Download CSV
                      </span>
                      <span className="block text-[11px] text-[#646D60]">
                        Excel &amp; Google Sheets
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleDownloadJson}
                    className="mt-0.5 flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left transition-colors hover:bg-[#F4F9FD] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#4480B5]"
                  >
                    <FileJson
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#4480B5]"
                      aria-hidden="true"
                    />
                    <span>
                      <span className="block text-xs font-semibold text-[#1F241D]">
                        Download JSON
                      </span>
                      <span className="block text-[11px] text-[#646D60]">
                        Structured task data
                      </span>
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Copy confirmation / failure feedback banner */}
        {copyFeedback.kind === 'success' && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 rounded-xl border border-[#D4DFCA] bg-[#F2F6EE] px-3.5 py-2 text-xs font-medium text-[#3B4C2F]"
          >
            <Check className="h-3.5 w-3.5 shrink-0 text-[#58694B]" aria-hidden="true" />
            <span>{copyFeedback.message}</span>
          </div>
        )}

        {copyFeedback.kind === 'error' && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-[#F0CEC3] bg-[#FCF4F1] px-3.5 py-2 text-xs font-medium text-[#9A3A24]"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#B84A32]" aria-hidden="true" />
            <span>{copyFeedback.message}</span>
          </div>
        )}
      </div>

      {/* Task Cards List */}
      {visibleTasks.length > 0 ? (
        <div className="space-y-3.5">
          {visibleTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onToggleComplete={onToggleComplete}
              onUpdateTask={onUpdateTask}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E5E2D9] bg-white px-6 py-12 text-center">
          <p className="text-sm font-medium text-[#1F241D]">
            No action items match this filter.
          </p>
          <p className="mt-1 text-sm text-[#6B7366]">
            {activeFilter === 'completed'
              ? 'Check off tasks as you finish them and they will appear here.'
              : 'Try switching back to view all extracted action items.'}
          </p>
          {activeFilter !== 'all' && (
            <button
              type="button"
              onClick={() => onFilterChange('all')}
              className="mt-4 inline-flex items-center justify-center rounded-lg bg-[#EEF2EA] px-4 py-2 text-xs font-semibold text-[#3F4E35] transition-colors hover:bg-[#E1E8DB] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58694B]"
            >
              Show all tasks
            </button>
          )}
        </div>
      )}
    </section>
  );
}
