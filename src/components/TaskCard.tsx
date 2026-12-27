import { useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Mail,
  Pencil,
  Phone,
  Quote,
  Send,
  User,
} from 'lucide-react';
import type { TaskItem, TaskPriority } from '../types';
import {
  applyResolvedTaskDetails,
  getEmailNotificationStatusLabel,
  getMissingTaskDetails,
  hasTriggeredEmail,
  isMissingDueDate,
  isMissingOwner,
  isUrgentTask,
} from '../utils/tasks';

interface TaskCardProps {
  task: TaskItem;
  onToggleComplete: (id: string) => void;
  onUpdateTask: (updated: TaskItem) => void;
}

const PRIORITY_LABELS: Record<
  TaskItem['priority'],
  { text: string; toneClass: string }
> = {
  high: { text: 'High priority', toneClass: 'text-[#B84A32] font-medium' },
  medium: { text: 'Medium priority', toneClass: 'text-[#586054] font-medium' },
  low: { text: 'Low priority', toneClass: 'text-[#788073]' },
};

export function TaskCard({
  task,
  onToggleComplete,
  onUpdateTask,
}: TaskCardProps) {
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [resolving, setResolving] = useState(false);

  const [draftOwner, setDraftOwner] = useState('');
  const [draftDueDate, setDraftDueDate] = useState('');
  const [draftEmail, setDraftEmail] = useState('');
  const [draftPriority, setDraftPriority] = useState<TaskPriority>(task.priority);
  const [confirmResolved, setConfirmResolved] = useState(false);

  const urgent = isUrgentTask(task);
  const emailTriggered = hasTriggeredEmail(task);
  const emailStatusLabel = getEmailNotificationStatusLabel(task);
  const priorityInfo = PRIORITY_LABELS[task.priority] ?? PRIORITY_LABELS.medium;
  const missingFields = getMissingTaskDetails(task);

  const cardSurfaceClass = task.completed
    ? 'border-[#E7E4DC] bg-[#FAF9F6]/85'
    : urgent
      ? 'border-[#EDCAC0] bg-white'
      : 'border-[#E5E2D9] bg-white';

  const openResolveForm = () => {
    setDraftOwner(isMissingOwner(task.owner) ? '' : task.owner);
    setDraftDueDate(isMissingDueDate(task.due_date) ? '' : task.due_date ?? '');
    setDraftEmail(task.email ?? '');
    setDraftPriority(task.priority);
    setConfirmResolved(false);
    setResolving(true);
  };

  const handleCancelResolve = () => {
    setResolving(false);
  };

  const handleSaveResolve = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = applyResolvedTaskDetails(task, {
      owner: draftOwner,
      due_date: draftDueDate || null,
      email: draftEmail,
      priority: draftPriority,
      confirmResolved,
    });
    onUpdateTask(updated);
    setResolving(false);
  };

  const draftOwnerMissing = isMissingOwner(draftOwner);
  const draftDueMissing = isMissingDueDate(draftDueDate);
  const needsExplicitConfirm = missingFields.length === 0;
  const willClearReview = needsExplicitConfirm
    ? !draftOwnerMissing && !draftDueMissing && confirmResolved
    : !draftOwnerMissing && !draftDueMissing;

  const missingSummaryLabels = missingFields.map((field) =>
    field === 'owner' ? 'Task owner' : 'Deadline'
  );

  const emailBadgeClass =
    emailStatusLabel === 'Failed'
      ? 'bg-[#FCF0EC] text-[#B84A32]'
      : emailStatusLabel === 'Drafted'
        ? 'bg-[#F0F5FA] text-[#4A6B8A]'
        : 'bg-[#ECF4FB] text-[#3B71A3]';

  return (
    <article
      data-testid="task-card"
      data-urgent={urgent ? 'true' : 'false'}
      data-completed={task.completed ? 'true' : 'false'}
      data-needs-review={task.needs_review ? 'true' : 'false'}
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
          {/* Primary title & status callouts */}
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

            {(urgent || task.needs_review || emailTriggered) && (
              <div className="flex flex-wrap items-center gap-2">
                {urgent && (
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[#FCF0EC] px-2.5 py-1 text-xs font-semibold text-[#B84A32] whitespace-nowrap shrink-0">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Urgent · Within 24h
                  </span>
                )}
                {task.needs_review && (
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[#FDF6E7] px-2.5 py-1 text-xs font-semibold text-[#9A6316] whitespace-nowrap shrink-0">
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Needs Review
                  </span>
                )}
                {emailTriggered && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${emailBadgeClass}`}
                  >
                    <Send className="h-3 w-3" aria-hidden="true" />
                    Email {emailStatusLabel}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Clean unboxed metadata row */}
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

          {/* Card actions & collapsible disclosures */}
          {(task.source_quote || emailTriggered || task.needs_review) && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-t border-[#F0EEE8] pt-3.5">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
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

              {task.needs_review && (
                <button
                  type="button"
                  aria-expanded={resolving}
                  onClick={() =>
                    resolving ? handleCancelResolve() : openResolveForm()
                  }
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#EBD6A8] bg-[#FDF6E7] px-3 py-1.5 text-xs font-semibold text-[#8A5610] transition-colors hover:border-[#DFC285] hover:bg-[#F9EED3] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A6316]"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{resolving ? 'Close Editor' : 'Resolve Details'}</span>
                </button>
              )}
            </div>
          )}

          {/* Inline Resolve Details Form */}
          {resolving && task.needs_review && (
            <form
              onSubmit={handleSaveResolve}
              aria-label={`Resolve missing details for ${task.title}`}
              className="mt-3.5 rounded-xl border border-[#E6DFCF] bg-[#FAF9F6] p-4"
            >
              <div className="mb-3 flex items-start gap-2 text-xs text-[#7D5214]">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <p>
                  {missingSummaryLabels.length > 0 ? (
                    <>
                      <span className="font-semibold">Missing or unclear: </span>
                      {missingSummaryLabels.join(', ')}. Fill in the details below to
                      resolve this item.
                    </>
                  ) : (
                    <>
                      <span className="font-semibold">Flagged for review: </span>
                      Verify or update the owner and deadline below, then confirm when
                      resolved.
                    </>
                  )}
                </p>
              </div>

              {task.source_quote && (
                <blockquote className="mb-3.5 rounded-lg border border-[#EAE6DC] bg-white px-3.5 py-2.5 text-xs leading-relaxed italic text-[#4B5347]">
                  <span className="not-italic font-medium text-[#6B7366]">
                    Source quote:{' '}
                  </span>
                  “{task.source_quote}”
                </blockquote>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={`resolve-owner-${task.id}`}
                    className="mb-1 flex items-center justify-between text-xs font-medium text-[#2F362C]"
                  >
                    <span>Assigned To</span>
                    {draftOwnerMissing && (
                      <span className="text-[11px] font-semibold text-[#9A6316]">
                        Required
                      </span>
                    )}
                  </label>
                  <input
                    id={`resolve-owner-${task.id}`}
                    type="text"
                    value={draftOwner}
                    onChange={(e) => setDraftOwner(e.target.value)}
                    placeholder="e.g., Alex or Maya"
                    className="w-full rounded-lg border border-[#D8D4C9] bg-white px-3 py-2 text-sm text-[#1F241D] placeholder:text-[#6E776A] focus:border-[#58694B] focus:outline-none focus:ring-2 focus:ring-[#58694B]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`resolve-due-${task.id}`}
                    className="mb-1 flex items-center justify-between text-xs font-medium text-[#2F362C]"
                  >
                    <span>Deadline</span>
                    {draftDueMissing && (
                      <span className="text-[11px] font-semibold text-[#9A6316]">
                        Required
                      </span>
                    )}
                  </label>
                  <input
                    id={`resolve-due-${task.id}`}
                    type="text"
                    value={draftDueDate}
                    onChange={(e) => setDraftDueDate(e.target.value)}
                    placeholder="e.g., Friday at 3:00 PM"
                    className="w-full rounded-lg border border-[#D8D4C9] bg-white px-3 py-2 text-sm text-[#1F241D] placeholder:text-[#6E776A] focus:border-[#58694B] focus:outline-none focus:ring-2 focus:ring-[#58694B]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`resolve-email-${task.id}`}
                    className="mb-1 block text-xs font-medium text-[#2F362C]"
                  >
                    Email (optional)
                  </label>
                  <input
                    id={`resolve-email-${task.id}`}
                    type="email"
                    value={draftEmail}
                    onChange={(e) => setDraftEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full rounded-lg border border-[#D8D4C9] bg-white px-3 py-2 text-sm text-[#1F241D] placeholder:text-[#6E776A] focus:border-[#58694B] focus:outline-none focus:ring-2 focus:ring-[#58694B]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`resolve-priority-${task.id}`}
                    className="mb-1 block text-xs font-medium text-[#2F362C]"
                  >
                    Priority
                  </label>
                  <select
                    id={`resolve-priority-${task.id}`}
                    value={draftPriority}
                    onChange={(e) =>
                      setDraftPriority(e.target.value as TaskPriority)
                    }
                    className="w-full rounded-lg border border-[#D8D4C9] bg-white px-3 py-2 text-sm text-[#1F241D] focus:border-[#58694B] focus:outline-none focus:ring-2 focus:ring-[#58694B]/15"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>

              {needsExplicitConfirm && (
                <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-[#2F362C]">
                  <input
                    type="checkbox"
                    checked={confirmResolved}
                    onChange={(e) => setConfirmResolved(e.target.checked)}
                    className="h-4 w-4 rounded border-[#C2BFB2] accent-[#58694B]"
                  />
                  <span>I have reviewed and confirmed these task details</span>
                </label>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE6DC] pt-3">
                <p className="text-[11px] text-[#5E6759]">
                  {willClearReview
                    ? 'Saving will clear the Needs Review badge. No emails will be sent.'
                    : 'Partial updates can be saved, but Needs Review stays until required details are resolved.'}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCancelResolve}
                    className="inline-flex min-h-[36px] items-center justify-center rounded-lg border border-[#DCD8CD] bg-white px-3.5 py-1.5 text-xs font-medium text-[#464E42] transition-colors hover:bg-[#F3F1EA] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58694B]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex min-h-[36px] items-center justify-center rounded-lg bg-[#58694B] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#47563C] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58694B]"
                  >
                    Save
                  </button>
                </div>
              </div>
            </form>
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
                  <dt className="font-semibold text-[#3B71A3]">Status:</dt>
                  <dd className="font-medium text-[#1F2C38]">
                    {emailStatusLabel}
                  </dd>
                </div>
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
