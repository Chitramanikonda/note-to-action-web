import test from 'node:test';
import assert from 'node:assert/strict';
import type { TaskItem } from '../types';
import {
  applyResolvedTaskDetails,
  buildExportCsv,
  computeTaskStats,
  filterTasks,
  formatTasksAsMarkdown,
  getEmailNotificationStatusLabel,
  getMissingTaskDetails,
  sanitizeCsvCell,
  sortTasks,
} from './tasks';

const sampleTasks: TaskItem[] = [
  {
    id: '1',
    title: 'Low priority cleanup',
    owner: 'Unassigned',
    email: '',
    phone: '',
    due_date: null,
    priority: 'low',
    urgency: 'normal',
    source_quote: 'Clean up dashboard',
    needs_review: true,
    completed: false,
  },
  {
    id: '2',
    title: 'Urgent plumber call',
    owner: 'Alex',
    email: 'alex@example.com',
    phone: '555-0001',
    due_date: 'Tomorrow 8 AM',
    priority: 'high',
    urgency: 'needs immediate attention',
    source_quote: 'Call plumber first thing',
    needs_review: false,
    completed: false,
    email_action: {
      should_send: true,
      status: 'queued',
      to: 'alex@example.com',
      subject: 'Urgent plumber call',
      body: 'Please call at 8 AM.',
    },
  },
  {
    id: '3',
    title: 'Medium priority quotes',
    owner: 'Maya',
    email: 'maya@example.com',
    phone: '555-0002',
    due_date: 'Friday',
    priority: 'medium',
    urgency: 'normal',
    source_quote: 'Get two quotes',
    needs_review: false,
    completed: true,
  },
];

test('sortTasks places urgent tasks first, then sorts by priority', () => {
  const sorted = sortTasks(sampleTasks);
  assert.deepEqual(
    sorted.map((t) => t.id),
    ['2', '3', '1']
  );
});

test('filterTasks filters all, urgent, needs_review, and completed accurately', () => {
  assert.equal(filterTasks(sampleTasks, 'all').length, 3);
  assert.deepEqual(
    filterTasks(sampleTasks, 'urgent').map((t) => t.id),
    ['2']
  );
  assert.deepEqual(
    filterTasks(sampleTasks, 'needs_review').map((t) => t.id),
    ['1']
  );
  assert.deepEqual(
    filterTasks(sampleTasks, 'completed').map((t) => t.id),
    ['3']
  );
});

test('computeTaskStats counts totals, urgent, emails, review, and completed', () => {
  const stats = computeTaskStats(sampleTasks);
  assert.deepEqual(stats, {
    total: 3,
    urgent: 1,
    emailsTriggered: 1,
    needsReview: 1,
    completed: 1,
  });
});

test('formatTasksAsMarkdown produces readable task list with owner, deadline, priority, and status', () => {
  const md = formatTasksAsMarkdown({
    summary: 'Weekly sync summary.',
    tasks: sortTasks(sampleTasks),
  });

  assert.match(md, /# Note to Action — Task List/);
  assert.match(md, /Weekly sync summary\./);
  assert.match(md, /- \[ \] \*\*Urgent plumber call\*\* \[Urgent · Within 24h\]/);
  assert.match(md, /Assigned To: Alex · Deadline: Tomorrow 8 AM · Priority: High · Status: Open/);
  assert.match(md, /- \[x\] \*\*Medium priority quotes\*\*/);
  assert.match(md, /Status: Completed/);
  assert.match(md, /Assigned To: Not specified · Deadline: Not specified/);
  assert.match(md, /Email \(Queued\) → To: alex@example\.com/);
});

test('getMissingTaskDetails identifies missing owner and due date', () => {
  assert.deepEqual(getMissingTaskDetails(sampleTasks[0]), ['owner', 'due_date']);
  assert.deepEqual(getMissingTaskDetails(sampleTasks[1]), []);
});

test('applyResolvedTaskDetails only clears needs_review when all required missing fields are resolved', () => {
  const missingBoth = sampleTasks[0];

  // Partial update (owner only) keeps needs_review true
  const partial = applyResolvedTaskDetails(missingBoth, {
    owner: 'Sam',
    due_date: null,
    email: 'sam@example.com',
    priority: 'medium',
  });
  assert.equal(partial.owner, 'Sam');
  assert.equal(partial.due_date, null);
  assert.equal(partial.needs_review, true);
  assert.equal(partial.source_quote, 'Clean up dashboard');

  // Complete update (owner + due_date) clears needs_review
  const resolved = applyResolvedTaskDetails(partial, {
    owner: 'Sam',
    due_date: 'Next Tuesday',
    email: 'sam@example.com',
    priority: 'medium',
  });
  assert.equal(resolved.owner, 'Sam');
  assert.equal(resolved.due_date, 'Next Tuesday');
  assert.equal(resolved.needs_review, false);
  assert.equal(resolved.source_quote, 'Clean up dashboard');
});

test('applyResolvedTaskDetails requires explicit confirmation when AI flagged a complete task for review', () => {
  const flaggedWithDetails: TaskItem = {
    ...sampleTasks[2],
    needs_review: true,
    completed: false,
  };

  const withoutConfirm = applyResolvedTaskDetails(flaggedWithDetails, {
    owner: 'Maya',
    due_date: 'Friday',
    email: 'maya@example.com',
    priority: 'medium',
    confirmResolved: false,
  });
  assert.equal(withoutConfirm.needs_review, true);

  const withConfirm = applyResolvedTaskDetails(flaggedWithDetails, {
    owner: 'Maya',
    due_date: 'Friday',
    email: 'maya@example.com',
    priority: 'medium',
    confirmResolved: true,
  });
  assert.equal(withConfirm.needs_review, false);
});

test('sanitizeCsvCell prevents formula injection and escapes commas and quotes', () => {
  assert.equal(sanitizeCsvCell('=CMD("calc")'), `"'=CMD(""calc"")"`);
  assert.equal(sanitizeCsvCell('+1+2'), `'+1+2`);
  assert.equal(sanitizeCsvCell('-2+3'), `'-2+3`);
  assert.equal(sanitizeCsvCell('@SUM(A1:A2)'), `'@SUM(A1:A2)`);
  assert.equal(sanitizeCsvCell('  =HYPERLINK("bad")'), `"'  =HYPERLINK(""bad"")"`);
  assert.equal(sanitizeCsvCell('Hello, "world"'), `"Hello, ""world"""`);
  assert.equal(sanitizeCsvCell('Plain text'), 'Plain text');
});

test('buildExportCsv outputs UTF-8 BOM, required 9 columns, Not specified defaults, and latest status', () => {
  const csv = buildExportCsv({
    summary: 'Sync',
    tasks: sampleTasks,
  });

  assert.equal(csv.startsWith('\uFEFF'), true);
  const lines = csv.slice(1).split('\r\n');
  assert.equal(
    lines[0],
    'Action Item,Assigned To,Due Date,Priority,Urgency,Completion Status,Needs Review,Email Notification Status,Source Quote'
  );
  assert.equal(
    lines[1],
    'Low priority cleanup,Not specified,Not specified,Low,Normal,Open,Yes,Not triggered,Clean up dashboard'
  );
  assert.equal(
    lines[2],
    'Urgent plumber call,Alex,Tomorrow 8 AM,High,Urgent · Within 24h,Open,No,Queued,Call plumber first thing'
  );
  assert.equal(
    lines[3],
    'Medium priority quotes,Maya,Friday,Medium,Normal,Completed,No,Not triggered,Get two quotes'
  );
});

test('getEmailNotificationStatusLabel defaults to Triggered and distinguishes explicit statuses', () => {
  assert.equal(getEmailNotificationStatusLabel(sampleTasks[0]), 'Not triggered');
  assert.equal(
    getEmailNotificationStatusLabel({
      ...sampleTasks[1],
      email_action: {
        should_send: true,
        to: 'alex@example.com',
        subject: 'Urgent',
        body: 'Body',
      },
    }),
    'Triggered'
  );
  assert.equal(getEmailNotificationStatusLabel(sampleTasks[1]), 'Queued');
  assert.equal(
    getEmailNotificationStatusLabel({
      ...sampleTasks[1],
      email_action: { ...sampleTasks[1].email_action!, status: 'drafted' },
    }),
    'Drafted'
  );
  assert.equal(
    getEmailNotificationStatusLabel({
      ...sampleTasks[1],
      email_action: { ...sampleTasks[1].email_action!, status: 'sent' },
    }),
    'Sent'
  );
  assert.equal(
    getEmailNotificationStatusLabel({
      ...sampleTasks[1],
      email_action: { ...sampleTasks[1].email_action!, status: 'failed' },
    }),
    'Failed'
  );
});
