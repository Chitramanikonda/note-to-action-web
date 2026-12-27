import type {
  ExtractionResult,
  TaskFilter,
  TaskItem,
  TaskPriority,
  TaskStats,
} from '../types';

const PRIORITY_RANK: Record<TaskPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

const UNCLEAR_OWNER_VALUES = new Set([
  '',
  'unassigned',
  'unknown',
  'tbd',
  'none',
  'someone',
  'not specified',
  'n/a',
]);

const UNCLEAR_DATE_VALUES = new Set([
  '',
  'tbd',
  'unknown',
  'none',
  'null',
  'not specified',
  'unspecified',
  'n/a',
]);

export function isUrgentTask(task: TaskItem): boolean {
  return task.urgency === 'needs immediate attention';
}

export function hasTriggeredEmail(task: TaskItem): boolean {
  return Boolean(task.email_action?.should_send);
}

export function isMissingOwner(owner: string | null | undefined): boolean {
  const normalized = (owner ?? '').trim().toLowerCase();
  return UNCLEAR_OWNER_VALUES.has(normalized);
}

export function isMissingDueDate(dueDate: string | null | undefined): boolean {
  const normalized = (dueDate ?? '').trim().toLowerCase();
  return UNCLEAR_DATE_VALUES.has(normalized);
}

export type MissingDetailField = 'owner' | 'due_date';

/**
 * Identifies which required details (owner, deadline) are missing or unclear.
 */
export function getMissingTaskDetails(task: TaskItem): MissingDetailField[] {
  const missing: MissingDetailField[] = [];
  if (isMissingOwner(task.owner)) missing.push('owner');
  if (isMissingDueDate(task.due_date)) missing.push('due_date');
  return missing;
}

export interface ResolveTaskUpdates {
  owner: string;
  due_date: string | null;
  email: string;
  priority: TaskPriority;
  confirmResolved?: boolean;
}

/**
 * Applies user edits to a task without inventing missing fields or modifying
 * source quotes / email actions. Removes `needs_review` ONLY when all required
 * missing or unclear information has been resolved.
 */
export function applyResolvedTaskDetails(
  task: TaskItem,
  updates: ResolveTaskUpdates
): TaskItem {
  const trimmedOwner = updates.owner.trim();
  const nextOwner = trimmedOwner || 'Unassigned';

  const trimmedDue = (updates.due_date ?? '').trim();
  const nextDueDate = trimmedDue ? trimmedDue : null;

  const nextEmail = updates.email.trim();
  const originallyHadMissingFields = getMissingTaskDetails(task).length > 0;

  const ownerResolved = !isMissingOwner(nextOwner);
  const dueDateResolved = !isMissingDueDate(nextDueDate);

  const allResolved = originallyHadMissingFields
    ? ownerResolved && dueDateResolved
    : ownerResolved && dueDateResolved && Boolean(updates.confirmResolved);

  return {
    ...task,
    owner: nextOwner,
    due_date: nextDueDate,
    email: nextEmail,
    priority: updates.priority,
    needs_review: task.needs_review ? !allResolved : false,
  };
}

export function getEmailNotificationStatusLabel(task: TaskItem): string {
  const action = task.email_action;
  if (!action || !action.should_send) {
    return 'Not triggered';
  }

  switch (action.status) {
    case 'sent':
      return 'Sent';
    case 'failed':
      return 'Failed';
    case 'drafted':
      return 'Drafted';
    case 'queued':
      return 'Queued';
    default:
      return 'Triggered';
  }
}

export function formatPriorityLabel(priority: TaskPriority): string {
  switch (priority) {
    case 'high':
      return 'High';
    case 'low':
      return 'Low';
    case 'medium':
    default:
      return 'Medium';
  }
}

/**
 * Returns a new task list sorted with urgent (<24h) tasks first,
 * then by priority (high -> medium -> low), preserving original order for ties.
 */
export function sortTasks(tasks: TaskItem[]): TaskItem[] {
  return tasks
    .map((task, index) => ({ task, index }))
    .sort((a, b) => {
      const aUrgent = isUrgentTask(a.task) ? 0 : 1;
      const bUrgent = isUrgentTask(b.task) ? 0 : 1;
      if (aUrgent !== bUrgent) return aUrgent - bUrgent;

      const aPriority = PRIORITY_RANK[a.task.priority] ?? 1;
      const bPriority = PRIORITY_RANK[b.task.priority] ?? 1;
      if (aPriority !== bPriority) return aPriority - bPriority;

      return a.index - b.index;
    })
    .map((entry) => entry.task);
}

export function filterTasks(tasks: TaskItem[], filter: TaskFilter): TaskItem[] {
  switch (filter) {
    case 'urgent':
      return tasks.filter(isUrgentTask);
    case 'needs_review':
      return tasks.filter((t) => t.needs_review);
    case 'completed':
      return tasks.filter((t) => t.completed);
    case 'all':
    default:
      return tasks;
  }
}

export function computeTaskStats(tasks: TaskItem[]): TaskStats {
  let urgent = 0;
  let emailsTriggered = 0;
  let needsReview = 0;
  let completed = 0;

  for (const task of tasks) {
    if (isUrgentTask(task)) urgent += 1;
    if (hasTriggeredEmail(task)) emailsTriggered += 1;
    if (task.needs_review) needsReview += 1;
    if (task.completed) completed += 1;
  }

  return {
    total: tasks.length,
    urgent,
    emailsTriggered,
    needsReview,
    completed,
  };
}

/**
 * Formats extracted action items into clean, readable Markdown suited for
 * pasting into emails, messaging apps, and documents.
 */
export function formatTasksAsMarkdown(result: ExtractionResult): string {
  const lines: string[] = [];
  lines.push('# Note to Action — Task List');
  lines.push('');

  if (result.summary) {
    lines.push('## Summary');
    lines.push(result.summary);
    lines.push('');
  }

  lines.push('## Action Items');
  lines.push('');

  if (result.tasks.length === 0) {
    lines.push('_No action items extracted._');
    return lines.join('\n');
  }

  for (const task of result.tasks) {
    const check = task.completed ? 'x' : ' ';
    const statusLabel = task.completed ? 'Completed' : 'Open';
    const urgentTag = isUrgentTask(task) ? ' [Urgent · Within 24h]' : '';
    const reviewTag = task.needs_review ? ' [Needs Review]' : '';

    lines.push(`- [${check}] **${task.title}**${urgentTag}${reviewTag}`);

    const ownerDisplay = isMissingOwner(task.owner) ? 'Not specified' : task.owner;
    const dueDisplay = isMissingDueDate(task.due_date)
      ? 'Not specified'
      : task.due_date!;

    const metaParts: string[] = [
      `Assigned To: ${ownerDisplay}`,
      `Deadline: ${dueDisplay}`,
      `Priority: ${formatPriorityLabel(task.priority)}`,
      `Status: ${statusLabel}`,
    ];

    if (task.email) metaParts.push(`Email: ${task.email}`);
    if (task.phone) metaParts.push(`Phone: ${task.phone}`);

    lines.push(`  - ${metaParts.join(' · ')}`);

    if (task.source_quote) {
      lines.push(`  - Source Quote: "${task.source_quote}"`);
    }

    if (task.email_action?.should_send) {
      const emailStatus = getEmailNotificationStatusLabel(task);
      lines.push(
        `  - Email (${emailStatus}) → To: ${task.email_action.to || task.email || 'Not specified'} | Subject: ${task.email_action.subject || 'Not specified'}`
      );
    }
  }

  return lines.join('\n');
}

export function buildExportJson(result: ExtractionResult): string {
  return JSON.stringify(result, null, 2);
}

const FORMULA_TRIGGER_REGEX = /^[\s]*[=+\-@\t\r]/;

/**
 * Safely neutralizes spreadsheet formula injection (CSV/Excel/Google Sheets)
 * and applies RFC 4180 quoting and double-quote escaping.
 */
export function sanitizeCsvCell(rawValue: string | null | undefined): string {
  let value = (rawValue ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  if (FORMULA_TRIGGER_REGEX.test(value)) {
    value = `'${value}`;
  }

  if (/[,"\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }

  return value;
}

const CSV_HEADERS = [
  'Action Item',
  'Assigned To',
  'Due Date',
  'Priority',
  'Urgency',
  'Completion Status',
  'Needs Review',
  'Email Notification Status',
  'Source Quote',
] as const;

/**
 * Builds an Excel- and Google Sheets-compatible UTF-8 CSV (with BOM)
 * reflecting the latest task details, statuses, and formula-injection safety.
 */
export function buildExportCsv(result: ExtractionResult): string {
  const rows: string[] = [CSV_HEADERS.map((h) => sanitizeCsvCell(h)).join(',')];

  for (const task of result.tasks) {
    const rowValues = [
      task.title.trim() || 'Not specified',
      isMissingOwner(task.owner) ? 'Not specified' : task.owner.trim(),
      isMissingDueDate(task.due_date) ? 'Not specified' : task.due_date!.trim(),
      formatPriorityLabel(task.priority),
      isUrgentTask(task) ? 'Urgent · Within 24h' : 'Normal',
      task.completed ? 'Completed' : 'Open',
      task.needs_review ? 'Yes' : 'No',
      getEmailNotificationStatusLabel(task),
      task.source_quote.trim() || 'Not specified',
    ];

    rows.push(rowValues.map((cell) => sanitizeCsvCell(cell)).join(','));
  }

  // UTF-8 BOM ensures Microsoft Excel renders Unicode punctuation cleanly
  return `\uFEFF${rows.join('\r\n')}`;
}
