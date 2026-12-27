import type {
  EmailAction,
  ExtractionResult,
  TaskItem,
  TaskPriority,
  TaskUrgency,
} from '../types';

export class WebhookParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WebhookParseError';
  }
}

/**
 * Strips markdown code fences (e.g. ```json ... ```) and trims whitespace.
 * If prose surrounds a fenced block or a JSON object, extracts the JSON payload cleanly.
 */
export function stripMarkdownFences(rawText: string): string {
  const trimmed = rawText.trim();

  // Check for fenced code blocks like ```json ... ``` or ``` ... ```
  const fenceMatch = trimmed.match(/```(?:json|JSON)?\s*([\s\S]*?)```/);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }

  return trimmed;
}

/**
 * Attempts to parse a JSON string, handling markdown fences and leading/trailing prose.
 */
function safeParseJsonString(input: string): unknown {
  const cleaned = stripMarkdownFences(input);

  try {
    return JSON.parse(cleaned);
  } catch {
    // Fallback: try extracting the outermost {...} or [...] slice if extra commentary surrounds it
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const candidate = cleaned.slice(firstBrace, lastBrace + 1);
      try {
        return JSON.parse(candidate);
      } catch {
        // continue to array fallback
      }
    }

    const firstBracket = cleaned.indexOf('[');
    const lastBracket = cleaned.lastIndexOf(']');
    if (firstBracket !== -1 && lastBracket > firstBracket) {
      const candidate = cleaned.slice(firstBracket, lastBracket + 1);
      try {
        return JSON.parse(candidate);
      } catch {
        // fall through to throw
      }
    }

    throw new WebhookParseError(
      'The webhook returned text that could not be parsed as valid JSON.'
    );
  }
}

function asString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return fallback;
}

function asNullableString(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const str = asString(value);
  if (!str || str.toLowerCase() === 'null' || str.toLowerCase() === 'none') {
    return null;
  }
  return str;
}

function asBoolean(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === 'yes' || normalized === '1') return true;
    if (normalized === 'false' || normalized === 'no' || normalized === '0') return false;
  }
  return fallback;
}

function normalizePriority(value: unknown): TaskPriority {
  const normalized = asString(value).toLowerCase();
  if (normalized === 'high' || normalized === 'urgent' || normalized === 'critical') {
    return 'high';
  }
  if (normalized === 'low') {
    return 'low';
  }
  return 'medium';
}

function normalizeUrgency(value: unknown, priority: TaskPriority): TaskUrgency {
  const normalized = asString(value).toLowerCase();
  if (
    normalized === 'needs immediate attention' ||
    normalized === 'immediate' ||
    normalized === 'urgent'
  ) {
    return 'needs immediate attention';
  }
  if (normalized === 'normal' || normalized === 'standard') {
    return 'normal';
  }
  return priority === 'high' ? 'needs immediate attention' : 'normal';
}

function normalizeEmailStatus(
  value: unknown
): EmailAction['status'] | undefined {
  const normalized = asString(value).toLowerCase();
  if (
    normalized === 'drafted' ||
    normalized === 'queued' ||
    normalized === 'sent' ||
    normalized === 'failed'
  ) {
    return normalized;
  }
  return undefined;
}

function normalizeEmailAction(raw: unknown): EmailAction | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return undefined;
  }

  const obj = raw as Record<string, unknown>;
  const should_send = asBoolean(obj.should_send ?? obj.shouldSend, false);
  const to = asString(obj.to);
  const subject = asString(obj.subject);
  const body = asString(obj.body);
  const status = normalizeEmailStatus(obj.status ?? obj.delivery_status);

  return {
    should_send,
    to,
    subject,
    body,
    ...(status ? { status } : {}),
  };
}

function normalizeTask(raw: unknown, index: number): TaskItem {
  const obj =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};

  const priority = normalizePriority(obj.priority);
  const urgency = normalizeUrgency(obj.urgency, priority);
  const title = asString(obj.title ?? obj.task ?? obj.description, `Untitled task ${index + 1}`);
  const id = asString(obj.id, `task-${index + 1}`);
  const owner = asString(obj.owner ?? obj.assignee, 'Unassigned');
  const email = asString(obj.email);
  const phone = asString(obj.phone);
  const due_date = asNullableString(obj.due_date ?? obj.dueDate);
  const source_quote = asString(obj.source_quote ?? obj.sourceQuote);
  const needs_review = asBoolean(obj.needs_review ?? obj.needsReview, false);
  const completed = asBoolean(obj.completed, false);
  const email_action = normalizeEmailAction(obj.email_action ?? obj.emailAction);

  return {
    id,
    title,
    owner,
    email,
    phone,
    due_date,
    priority,
    urgency,
    source_quote,
    needs_review,
    completed,
    ...(email_action ? { email_action } : {}),
  };
}

/**
 * Recursively unwraps common n8n wrapper shapes:
 * - raw JSON string (possibly markdown fenced)
 * - array wrapper: [{ output: "..." }] or [{ summary, tasks }] or [{ json: { ... } }]
 * - envelope object: { output: "..." }, { data: ... }, { result: ... }, { json: ... }
 */
function unwrapPayload(raw: unknown, depth = 0): Record<string, unknown> {
  if (depth > 6) {
    throw new WebhookParseError('Webhook response was nested too deeply to parse.');
  }

  if (typeof raw === 'string') {
    const parsed = safeParseJsonString(raw);
    return unwrapPayload(parsed, depth + 1);
  }

  if (Array.isArray(raw)) {
    if (raw.length === 0) {
      throw new WebhookParseError('The webhook returned an empty list.');
    }
    // Check if it looks like an array of tasks directly vs an n8n item wrapper
    const first = raw[0];
    if (
      first &&
      typeof first === 'object' &&
      !Array.isArray(first) &&
      ('title' in first || 'owner' in first) &&
      !('tasks' in first) &&
      !('output' in first) &&
      !('json' in first)
    ) {
      return { summary: '', tasks: raw };
    }
    return unwrapPayload(first, depth + 1);
  }

  if (!raw || typeof raw !== 'object') {
    throw new WebhookParseError('Unexpected webhook response format. Expected JSON data.');
  }

  const record = raw as Record<string, unknown>;

  if (Array.isArray(record.tasks)) {
    return record;
  }

  // Unwrap common n8n/LLM wrapper keys
  for (const key of ['output', 'json', 'data', 'result', 'response', 'text', 'body']) {
    if (key in record && record[key] !== undefined && record[key] !== null) {
      return unwrapPayload(record[key], depth + 1);
    }
  }

  throw new WebhookParseError(
    'Could not find a valid "tasks" array in the webhook response.'
  );
}

/**
 * Safely parses n8n webhook responses in either direct `{ summary, tasks }` format
 * or stringified/fenced `{ output: "```json ... ```" }` formats.
 */
export function parseWebhookResponse(raw: unknown): ExtractionResult {
  const unwrapped = unwrapPayload(raw);
  const rawTasks = unwrapped.tasks;

  if (!Array.isArray(rawTasks)) {
    throw new WebhookParseError('The webhook response did not include a list of tasks.');
  }

  const tasks = rawTasks.map((item, idx) => normalizeTask(item, idx));
  const summary = asString(
    unwrapped.summary,
    tasks.length > 0
      ? `Extracted ${tasks.length} action ${tasks.length === 1 ? 'item' : 'items'} from your notes.`
      : 'No action items were found in the transcript.'
  );

  return {
    summary,
    tasks,
  };
}
