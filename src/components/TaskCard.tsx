import { useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Mail,
  Phone,
  Quote,
  Send,
  User,
} from 'lucide-react';
import type { TaskItem } from '../types';
import { hasTriggeredEmail, isUrgentTask } from '../utils/tasks';

interface TaskCardProps {
  task: TaskItem;
  onToggleComplete: (id: string) => void;
}

const PRIORITY_LABELS: Record<
  TaskItem['priority'],
  { text: string; toneClass: string }
> = {
  high: { text: 'High priority', toneClass: 'text-[#B84A32] font-medium' },
  medium: { text: 'Medium priority', toneClass: 'text-[#586054] font-medium' },
  low: { text: 'Low priority', toneClass: 'text-[#788073]' },
};

export function TaskCard({ task, onToggleComplete }: TaskCardProps) {
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);

  const urgent = isUrgentTask(task);
  const emailTriggered = hasTriggeredEmail(task);
  const priorityInfo = PRIORITY_LABELS[task.priority] ?? PRIORITY_LABELS.medium;

  const cardSurfaceClass = task.completed
    ? 'border-[#E7E4DC] bg-[#FAF9F6]/85'
    : urgent
      ? 'border-[#EDCAC0] bg-white'
      : 'border-[#E5E2D9] bg-white';

  return (
    <article
      data-testid="task-card"
      data-urgent={urgent ? 'true' : 'false'}
      data-completed={task.completed ? 'true' : 'false'}
      className={`rounded-2xl border p-5 transition-colors duration-150 sm:p-6 ${cardSurfaceClass}`}
    >
      <div className="flex items-start gap-3.5">
        {/* Accessible completion checkbox with >= 44px native hit target */}
        <label className="relative -m-2 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl transition-colors hover:bg-[#F3F1EA]">
          <input
            type="checkbox"
            checked={task.completed}
            onChange={() => onToggleComplete(task.id)}
            aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`}
            className="peer absolute inset-0 m-0 h-full w-full cursor-pointer opacity-0"
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none flex h-5 w-5 items-center justify-center rounded-md border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#58694B] peer-focus-visible:ring-offset-2 ${
              task.completed
                ? 'border-[#58694B] bg-[#58694B] text-white'
                : 'border-[#C2BFB2] bg-white text-transparent peer-hover:border-[#58694B]'
            }`}
          >
            <Check className="h-3.5 w-3.5 stroke-[2.75]" />
          </span>
        </label>

        <div className="min-w-0 flex-1">
          {/* Primary title */}
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <h3
              className={`text-[16px] font-semibold leading-snug transition-colors ${
                task.completed
                  ? 'text-[#7A8275] line-through decoration-[#A8AEA4]'
                  : 'text-[#1F241D]'
              }`}
            >
              {task.title}
            </h3>

            {/* High-signal semantic callouts (paired with icons + text, never color-only) */}
            {(urgent || task.needs_review || emailTriggered) && (
              <div className="flex flex-wrap items-center gap-2">
                {urgent && (
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[#FCF0EC] px-2.5 py-1 text-xs font-semibold text-[#B84A32] whitespace-nowrap shrink-0">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Needs Immediate Attention (&lt;24h)
                  </span>
                )}
                {task.needs_review && (
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[#FDF6E7] px-2.5 py-1 text-xs font-semibold text-[#9A6316] whitespace-nowrap shrink-0">
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Needs Review
                  </span>
                )}
                {emailTriggered && (
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[#ECF4FB] px-2.5 py-1 text-xs font-semibold text-[#3B71A3] whitespace-nowrap shrink-0">
                    <Send className="h-3 w-3" aria-hidden="true" />
                    Email Triggered
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Clean unboxed metadata row with subtle icons and typographic separators */}
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-[#586054]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#2F362C]">
              <User className="h-3.5 w-3.5 text-[#788073]" aria-hidden="true" />
              {task.owner || 'Unassigned'}
            </span>

            {task.due_date && (
              <>
                <span className="text-[#CBC7BC]" aria-hidden="true">
                  ·
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 ${
                    urgent && !task.completed
                      ? 'font-medium text-[#B84A32]'
                      : 'text-[#4B5347]'
                  }`}
                >
                  <Calendar className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
                  Due {task.due_date}
                </span>
              </>
            )}

            <span className="text-[#CBC7BC]" aria-hidden="true">
              ·
            </span>
            <span className={priorityInfo.toneClass}>{priorityInfo.text}</span>

            {task.email && (
              <>
                <span className="text-[#CBC7BC]" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 break-all text-[#4B5347]">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-[#4480B5]" aria-hidden="true" />
                  {task.email}
                </span>
              </>
            )}

            {task.phone && (
              <>
                <span className="text-[#CBC7BC]" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums text-[#4B5347]">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-[#788073]" aria-hidden="true" />
                  {task.phone}
                </span>
              </>
            )}
          </div>

          {/* Collapsible disclosures */}
          {(task.source_quote || emailTriggered) && (
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#F0EEE8] pt-3.5">
              {task.source_quote && (
                <button
                  type="button"
                  aria-expanded={quoteOpen}
                  onClick={() => setQuoteOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-md py-1 text-xs font-medium text-[#586054] transition-colors hover:text-[#1F241D] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58694B]"
                >
                  <Quote className="h-3.5 w-3.5 text-[#788073]" aria-hidden="true" />
                  <span>{quoteOpen ? 'Hide source quote' : 'View source quote'}</span>
                  {quoteOpen ? (
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              )}

              {emailTriggered && task.email_action && (
                <button
                  type="button"
                  aria-expanded={emailOpen}
                  onClick={() => setEmailOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-md py-1 text-xs font-medium text-[#3B71A3] transition-colors hover:text-[#28537B] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4480B5]"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {emailOpen
                      ? 'Hide email notification details'
                      : 'View email notification details'}
                  </span>
                  {emailOpen ? (
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              )}
            </div>
          )}

          {/* Expanded Source Quote */}
          {quoteOpen && task.source_quote && (
            <blockquote className="mt-3 rounded-xl bg-[#F6F4EE] px-4 py-3 text-sm leading-relaxed italic text-[#424A3E]">
              “{task.source_quote}”
            </blockquote>
          )}

          {/* Expanded Email Notification Details */}
          {emailOpen && emailTriggered && task.email_action && (
            <div className="mt-3 rounded-xl border border-[#D4E6F4] bg-[#F4F9FD] p-4 text-sm text-[#263747]">
              <dl className="grid gap-2">
                <div className="flex flex-wrap gap-x-2 text-xs">
                  <dt className="font-semibold text-[#3B71A3]">To:</dt>
                  <dd className="font-mono text-[#263747]">
                    {task.email_action.to || task.email || 'Matched contact'}
                  </dd>
                </div>
                <div className="flex flex-wrap gap-x-2 text-xs">
                  <dt className="font-semibold text-[#3B71A3]">Subject:</dt>
                  <dd className="font-medium text-[#1F2C38]">
                    {task.email_action.subject || '(No subject)'}
                  </dd>
                </div>
              </dl>
              {task.email_action.body && (
                <div className="mt-3 border-t border-[#DFECF6] pt-3 text-[13px] leading-relaxed whitespace-pre-line text-[#334454]">
                  {task.email_action.body}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
