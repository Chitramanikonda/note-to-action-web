import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import type { ExtractionResult, TaskFilter } from '../types';
import {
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
}

export function ResultsSection({
  result,
  activeFilter,
  onFilterChange,
  onToggleComplete,
}: ResultsSectionProps) {
  const [copied, setCopied] = useState(false);

  const stats = computeTaskStats(result.tasks);
  const visibleTasks = filterTasks(result.tasks, activeFilter);

  const filters: { id: TaskFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: stats.total },
    { id: 'urgent', label: 'Urgent', count: stats.urgent },
    { id: 'needs_review', label: 'Needs Review', count: stats.needsReview },
    { id: 'completed', label: 'Completed', count: stats.completed },
  ];

  const handleCopyMarkdown = async () => {
    const markdown = formatTasksAsMarkdown(result);
    try {
      await navigator.clipboard.writeText(markdown);
    } catch {
      // Fallback copy path when clipboard permissions are restricted
      const textarea = document.createElement('textarea');
      textarea.value = markdown;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadJson = () => {
    const jsonString = buildExportJson(result);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `note-to-action-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label="Extracted action items"
      className="mt-10 space-y-6"
    >
      <SummaryBanner summary={result.summary} stats={stats} />

      {/* Filter Bar & Export Controls */}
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
            onClick={handleCopyMarkdown}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DFDCD2] bg-white px-3.5 py-2 text-xs font-medium text-[#2E352B] transition-colors hover:border-[#CDD7C4] hover:bg-[#F5F8F2] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58694B]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#58694B]" aria-hidden="true" />
                <span className="text-[#435238]">Copied Markdown</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#6B7366]" aria-hidden="true" />
                <span>Copy as Markdown</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DFDCD2] bg-white px-3.5 py-2 text-xs font-medium text-[#2E352B] transition-colors hover:border-[#C7DFEE] hover:bg-[#F4F9FD] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4480B5]"
          >
            <Download className="h-3.5 w-3.5 text-[#4480B5]" aria-hidden="true" />
            <span>Download JSON</span>
          </button>
        </div>
      </div>

      {/* Task Cards List */}
      {visibleTasks.length > 0 ? (
        <div className="space-y-3.5">
          {visibleTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onToggleComplete={onToggleComplete}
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
