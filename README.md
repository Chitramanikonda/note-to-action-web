# Note to Action

**Less remembering. More doing.**

Turn messy meeting notes, voice memos, or household conversations into clear, prioritized action items—with automatic urgency highlighting, contact matching, and email notification tracking.

---

## What It Does

Everyday conversations are full of commitments that slip through the cracks. **Note to Action** bridges the gap between talking and doing in three simple steps:

1. **Paste** — Drop in a raw meeting transcript, family sync, or quick note (or try one of the built-in samples).
2. **Extract** — Sends your notes to an n8n workflow that identifies tasks, owners, deadlines, priorities, urgency (<24 hours), matched contacts, and email notifications.
3. **Act** — Review your prioritized dashboard, resolve missing details inline, check off completed items, and copy or export your task list anywhere.

---

## Key Features

- **Urgency Highlighting (`Urgent · Within 24h`)**: Automatically surfaces time-sensitive tasks due within 24 hours at the top of your list.
- **Resolve Missing Details**: Tasks flagged **Needs Review** include an inline **Resolve Details** editor showing exactly what is missing or unclear alongside the original source quote—updating dashboard counts and filters automatically without triggering duplicate emails.
- **Source Quote Verification**: Every extracted task includes a collapsible **View source quote** reference so you can verify why it was created.
- **Email Notification Tracking**: Displays triggered email statuses (`Email Triggered`, `Email Sent`, `Email Queued`, `Email Drafted`, or `Email Failed`) with collapsible previews of the recipient, subject, and message body.
- **Filters & Progress Tracking**: Filter by **All**, **Urgent**, **Needs Review**, or **Completed**, and check off items as you finish them.
- **One-Click Copy & Export**:
  - **Copy Task List**: Copies a clean, readable checklist formatted for emails, Slack/Teams, or docs.
  - **Download CSV**: Opens cleanly in Microsoft Excel and Google Sheets with UTF-8 support and spreadsheet formula-injection protection.
  - **Download JSON**: Exports structured task data reflecting your latest edits and completion states.
- **Collapsible Original Transcript**: Automatically folds away after extraction so you can focus on your tasks, while letting you expand and edit your original notes anytime (with a guard warning before overwriting manual task edits).
- **One-Click Sample Notes**: Includes **Household Planning**, **Team Meeting**, and **Weekend Trip Planning** presets for instant testing.

---

## Connecting Your n8n Webhook

Open the **Settings** panel in the top-right corner of the app to view or customize:

1. **Webhook URL (POST)** — Your n8n webhook endpoint.
2. **Google Sheet URL (EmailDB)** — Spreadsheet URL used by your workflow to match names with email addresses and phone numbers.

### Request Format

The app sends a `POST` request with `Content-Type: application/json`:

```json
{
  "transcript": "<pasted notes>",
  "sheetUrl": "<Google Sheet URL from Settings>"
}
```

### Supported Response Formats

The built-in parser safely handles:

- Direct JSON objects: `{ "summary": "...", "tasks": [...] }`
- Stringified JSON inside an `output` field: `{ "output": "{\"summary\":..., \"tasks\":[...]}" }`
- Markdown-fenced JSON (` ```json ... ``` `) and n8n array wrappers (`[{ ... }]`)

> **Note:** When calling an n8n webhook directly from the browser, ensure CORS is enabled on your n8n Webhook node.

---

## Running Locally

### Prerequisites

- Node.js 20+

### Setup & Commands

```bash
# Install dependencies
npm install

# Start the development server (http://localhost:3000)
npm run dev

# Run unit tests (parser, task sorting/filtering, Resolve Details, CSV export)
npx tsx --test src/utils/parser.test.ts src/utils/tasks.test.ts

# Type-check and build for production
npm run lint
npm run build
```

---

## Deploying to Vercel

**Note to Action** is a pure frontend Vite + React application with zero backend or environment variable setup required:

1. Push the repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Keep the auto-detected **Vite** settings (`npm run build`, output directory `dist`) and click **Deploy**.

---

## Tech Stack

- **React 19** + **TypeScript**
- **Vite**
- **Tailwind CSS v4**
- **Lucide Icons**
- **n8n** (external webhook backend for task extraction & notifications)

---

*For work. For home. For everyday life.*
