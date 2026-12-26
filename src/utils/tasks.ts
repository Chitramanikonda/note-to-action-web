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

export function isUrgentTask(task: TaskItem): boolean {
  return task.urgency === 'needs immediate attention';
}

export function hasTriggeredEmail(task: TaskItem): boolean {
  return Boolean(task.email_action?.should_send);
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

export function formatTasksAsMarkdown(result: ExtractionResult): string {
  const lines: string[] = [];
  lines.push('# Note to Action — Extracted Tasks');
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
    const urgentTag = isUrgentTask(task) ? ' [Needs Immediate Attention <24h]' : '';
    const reviewTag = task.needs_review ? ' [Needs Review]' : '';

    lines.push(`- [${check}] **${task.title}**${urgentTag}${reviewTag}`);

    const metaParts: string[] = [];
    if (task.owner) metaParts.push(`Owner: ${task.owner}`);
    if (task.due_date) metaParts.push(`Due: ${task.due_date}`);
    metaParts.push(`Priority: ${task.priority}`);
    if (task.email) metaParts.push(`Email: ${task.email}`);
    if (task.phone) metaParts.push(`Phone: ${task.phone}`);

    lines.push(`  - ${metaParts.join(' · ')}`);

    if (task.source_quote) {
      lines.push(`  - Quote: "${task.source_quote}"`);
    }

    if (task.email_action?.should_send) {
      lines.push(
        `  - Email Triggered → To: ${task.email_action.to || task.email || 'Unknown'} | Subject: ${task.email_action.subject}`
      );
    }
  }

  return lines.join('\n');
}

export function buildExportJson(result: ExtractionResult): string {
  return JSON.stringify(result, null, 2);
}
