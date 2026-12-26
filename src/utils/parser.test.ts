import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseWebhookResponse,
  stripMarkdownFences,
  WebhookParseError,
} from './parser';

test('stripMarkdownFences extracts JSON inside ```json fences', () => {
  const input = 'Here is the result:\n```json\n{"summary":"Test","tasks":[]}\n```';
  assert.equal(stripMarkdownFences(input), '{"summary":"Test","tasks":[]}');
});

test('parseWebhookResponse handles direct { summary, tasks } object', () => {
  const payload = {
    summary: 'Quick standup summary',
    tasks: [
      {
        id: 't1',
        title: 'Ship staging fix',
        owner: 'Marcus',
        email: 'marcus@example.com',
        phone: '555-1010',
        due_date: 'Today 4 PM',
        priority: 'high',
        urgency: 'needs immediate attention',
        source_quote: 'Push PR by 4 PM',
        needs_review: false,
        completed: false,
        email_action: {
          should_send: true,
          to: 'marcus@example.com',
          subject: 'Staging fix due today',
          body: 'Please merge by 4 PM.',
        },
      },
    ],
  };

  const result = parseWebhookResponse(payload);
  assert.equal(result.summary, 'Quick standup summary');
  assert.equal(result.tasks.length, 1);
  assert.equal(result.tasks[0].urgency, 'needs immediate attention');
  assert.equal(result.tasks[0].email_action?.should_send, true);
});

test('parseWebhookResponse handles markdown-fenced JSON string inside output field', () => {
  const inner = JSON.stringify({
    summary: 'Household sync',
    tasks: [
      {
        id: 'h1',
        title: 'Call plumber',
        owner: 'Alex',
        email: 'alex@example.com',
        phone: '555-2222',
        due_date: 'Tomorrow 9 AM',
        priority: 'high',
        source_quote: 'Call plumber before 9 AM',
        needs_review: false,
        completed: false,
      },
      {
        id: 'h2',
        title: 'Check HOA calendar',
        owner: 'Maya',
        email: '',
        phone: '',
        due_date: null,
        priority: 'low',
        source_quote: 'Check HOA trash calendar',
        needs_review: true,
        completed: false,
      },
    ],
  });

  const result = parseWebhookResponse({
    output: '```json\n' + inner + '\n```',
  });

  assert.equal(result.summary, 'Household sync');
  assert.equal(result.tasks.length, 2);
  // Missing urgency should fall back to priority === "high"
  assert.equal(result.tasks[0].urgency, 'needs immediate attention');
  assert.equal(result.tasks[1].urgency, 'normal');
  assert.equal(result.tasks[1].due_date, null);
  assert.equal(result.tasks[1].needs_review, true);
});

test('parseWebhookResponse handles n8n array wrapper [{ output: "..." }]', () => {
  const result = parseWebhookResponse([
    {
      output: JSON.stringify({
        summary: 'Wrapped in n8n array',
        tasks: [
          {
            title: 'Confirm cabin check-in',
            owner: 'Nina',
            priority: 'medium',
          },
        ],
      }),
    },
  ]);

  assert.equal(result.summary, 'Wrapped in n8n array');
  assert.equal(result.tasks.length, 1);
  assert.equal(result.tasks[0].id, 'task-1');
  assert.equal(result.tasks[0].urgency, 'normal');
});

test('parseWebhookResponse throws WebhookParseError on invalid payloads', () => {
  assert.throws(
    () => parseWebhookResponse({ output: 'not valid json at all' }),
    WebhookParseError
  );
  assert.throws(
    () => parseWebhookResponse({ message: 'no tasks field here' }),
    WebhookParseError
  );
  assert.throws(() => parseWebhookResponse([]), WebhookParseError);
});
