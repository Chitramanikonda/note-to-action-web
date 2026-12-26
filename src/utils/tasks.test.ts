import test from 'node:test';
import assert from 'node:assert/strict';
import type { TaskItem } from '../types';
import {
  computeTaskStats,
  filterTasks,
  formatTasksAsMarkdown,
  sortTasks,
} from './tasks';

const sampleTasks: TaskItem[] = [
  {
    id: '1',
    title: 'Low priority cleanup',
    owner: 'Sam',
    email: 'sam@example.com',
    phone: '',
    due_date: 'Next week',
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

test('formatTasksAsMarkdown produces clean markdown checklist with metadata', () => {
  const md = formatTasksAsMarkdown({
    summary: 'Weekly sync summary.',
    tasks: sortTasks(sampleTasks),
  });

  assert.match(md, /# Note to Action — Extracted Tasks/);
  assert.match(md, /Weekly sync summary\./);
  assert.match(md, /- \[ \] \*\*Urgent plumber call\*\* \[Needs Immediate Attention <24h\]/);
  assert.match(md, /- \[x\] \*\*Medium priority quotes\*\*/);
  assert.match(md, /Email Triggered → To: alex@example\.com/);
});
