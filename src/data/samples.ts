import type { AppSettings, ExtractionResult, SampleTranscript } from '../types';

export const DEFAULT_SETTINGS: AppSettings = {
  webhookUrl: 'https://chitra01.app.n8n.cloud/webhook/extract-tasks',
  sheetUrl:
    'https://docs.google.com/spreadsheets/d/17fM8IB8EJoQSgnbkNHky6RbVZD4LEKgGA3rRIkpy3iI/edit?usp=drive_link',
};

export const SETTINGS_STORAGE_KEY = 'note-to-action-settings-v1';

export const SAMPLE_TRANSCRIPTS: SampleTranscript[] = [
  {
    id: 'household-urgent',
    label: 'Household Planning',
    description: 'Kitchen leak repair, school permission slip, and pharmacy pickup',
    transcript: `Sunday evening kitchen sync:
Maya: Quick heads-up before Monday starts — the pipe under the kitchen sink started dripping again. Alex, can you call the plumber first thing tomorrow morning before 9 AM so it doesn't ruin the cabinet?
Alex: On it. I'll call them at 8 AM sharp. Also, Leo's field trip permission slip and $25 fee are due to the school office by 3 PM tomorrow — Maya, can you sign and drop that off before pickup?
Maya: Yes, I'll handle the form tonight and hand it in tomorrow morning. Oh, we also need to pick up Grandpa's prescription refill from Oakridge Pharmacy by 5 PM tomorrow. Priya, could you swing by after work?
Priya: Sure thing, I'll stop by around 4:30 PM. Let's also remember to schedule the HVAC spring tune-up sometime next week — maybe Alex can get two quotes by Friday? And someone should double-check whether the HOA sent the updated trash pickup calendar for next month.`,
  },
  {
    id: 'team-meeting',
    label: 'Team Meeting',
    description: 'Product release checklist, customer follow-up, and Q2 roadmap notes',
    transcript: `Tuesday Product Standup — Q2 Release Prep:
Elena: Thanks everyone for joining. First priority: the billing webhook fix needs to go into staging today by 4 PM so QA can sign off tonight. Marcus, can you push that PR and notify the QA channel?
Marcus: Yep, wrapping up tests now — will merge to staging by 3:30 PM.
Elena: Great. Second, Meridian Health asked for an updated security questionnaire before tomorrow's 10 AM procurement call. Hannah, can you finalize the PDF and email it over to their lead today?
Hannah: Will do — I just need one answer from DevOps on log retention, so flag it for a quick review before sending if possible.
Elena: Got it. For later this week, Jordan, please draft the customer changelog announcement by Thursday afternoon, and Sam, can you clean up the onboarding analytics dashboard before next Monday's sprint review?`,
  },
  {
    id: 'family-travel',
    label: 'Weekend Trip Planning',
    description: 'Cabin check-in, car rental confirmation, and grocery list',
    transcript: `Quick call about the Lake Tahoe weekend trip:
Devon: Since we're leaving Friday morning, let's lock down the last details. Nina, can you confirm our early check-in code with the cabin host before 6 PM tonight?
Nina: Yes, I'll message the host right after this call. Devon, could you check the tire pressure and pick up snow chains from the auto shop by Thursday evening?
Devon: Added to my list. Also, we still haven't decided who is bringing the extra sleeping bags and firewood — let's confirm that with Chris tomorrow. And Maya offered to put together the grocery list for Friday breakfast and Saturday dinner by Wednesday night.`,
  },
];

export const SAMPLE_PREVIEW_RESULT: ExtractionResult = {
  summary:
    'Sunday household sync focused on three time-sensitive Monday tasks—calling the plumber for the kitchen sink leak, turning in Leo’s field trip permission slip, and picking up Grandpa’s prescription—plus two lower-priority home maintenance follow-ups.',
  tasks: [
    {
      id: 'task-1',
      title: 'Call plumber to repair dripping kitchen sink pipe',
      owner: 'Alex',
      email: 'alex.home@example.com',
      phone: '(555) 234-8812',
      due_date: 'Tomorrow, 9:00 AM',
      priority: 'high',
      urgency: 'needs immediate attention',
      source_quote:
        'Alex, can you call the plumber first thing tomorrow morning before 9 AM so it doesn’t ruin the cabinet?',
      needs_review: false,
      completed: false,
      email_action: {
        should_send: true,
        status: 'drafted',
        to: 'alex.home@example.com',
        subject: 'Urgent · Within 24h: Call plumber for kitchen sink leak by 9 AM',
        body: 'Hi Alex,\n\nQuick reminder from our Sunday kitchen sync: please call the plumber first thing tomorrow morning before 9:00 AM to inspect the dripping pipe under the kitchen sink before it damages the cabinet.\n\n— Note to Action',
      },
    },
    {
      id: 'task-2',
      title: 'Sign and drop off Leo’s field trip permission slip and $25 fee',
      owner: 'Maya',
      email: 'maya.home@example.com',
      phone: '(555) 234-9941',
      due_date: 'Tomorrow, 3:00 PM',
      priority: 'high',
      urgency: 'needs immediate attention',
      source_quote:
        'Leo’s field trip permission slip and $25 fee are due to the school office by 3 PM tomorrow — Maya, can you sign and drop that off before pickup?',
      needs_review: false,
      completed: false,
      email_action: {
        should_send: true,
        status: 'drafted',
        to: 'maya.home@example.com',
        subject: 'Urgent · Within 24h: Leo’s permission slip & $25 fee due by 3 PM',
        body: 'Hi Maya,\n\nReminder to sign Leo’s field trip permission slip and bring the $25 fee to the school office before 3:00 PM tomorrow.\n\n— Note to Action',
      },
    },
    {
      id: 'task-3',
      title: 'Pick up Grandpa’s prescription refill from Oakridge Pharmacy',
      owner: 'Priya',
      email: 'priya.family@example.com',
      phone: '(555) 391-4420',
      due_date: 'Tomorrow, 5:00 PM',
      priority: 'high',
      urgency: 'needs immediate attention',
      source_quote:
        'We also need to pick up Grandpa’s prescription refill from Oakridge Pharmacy by 5 PM tomorrow. Priya, could you swing by after work?',
      needs_review: false,
      completed: false,
      email_action: {
        should_send: true,
        status: 'drafted',
        to: 'priya.family@example.com',
        subject: 'Reminder: Pick up Grandpa’s prescription at Oakridge Pharmacy by 5 PM',
        body: 'Hi Priya,\n\nThanks for offering to swing by Oakridge Pharmacy around 4:30 PM tomorrow to pick up Grandpa’s prescription refill before the 5:00 PM cutoff.\n\n— Note to Action',
      },
    },
    {
      id: 'task-4',
      title: 'Request two quotes for HVAC spring tune-up',
      owner: 'Alex',
      email: 'alex.home@example.com',
      phone: '(555) 234-8812',
      due_date: 'This Friday',
      priority: 'medium',
      urgency: 'normal',
      source_quote:
        'Let’s also remember to schedule the HVAC spring tune-up sometime next week — maybe Alex can get two quotes by Friday?',
      needs_review: false,
      completed: false,
      email_action: {
        should_send: false,
        to: 'alex.home@example.com',
        subject: '',
        body: '',
      },
    },
    {
      id: 'task-5',
      title: 'Check if HOA sent updated trash pickup calendar for next month',
      owner: 'Unassigned',
      email: '',
      phone: '',
      due_date: null,
      priority: 'low',
      urgency: 'normal',
      source_quote:
        'And someone should double-check whether the HOA sent the updated trash pickup calendar for next month.',
      needs_review: true,
      completed: false,
    },
  ],
};
