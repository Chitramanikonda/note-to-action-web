import type { AppSettings, ExtractionResult } from '../types';
import { parseWebhookResponse, WebhookParseError } from './parser';
import { sortTasks } from './tasks';

export class WebhookRequestError extends Error {
  readonly kind: 'network' | 'http' | 'parse' | 'validation';

  constructor(
    message: string,
    kind: 'network' | 'http' | 'parse' | 'validation'
  ) {
    super(message);
    this.name = 'WebhookRequestError';
    this.kind = kind;
  }
}

export async function extractTasksFromWebhook(
  transcript: string,
  settings: AppSettings,
  signal?: AbortSignal
): Promise<ExtractionResult> {
  const trimmedTranscript = transcript.trim();
  if (!trimmedTranscript) {
    throw new WebhookRequestError(
      'Please paste a meeting or household transcript before extracting action items.',
      'validation'
    );
  }

  const webhookUrl = settings.webhookUrl.trim();
  if (!webhookUrl) {
    throw new WebhookRequestError(
      'Please enter a valid Webhook URL in Settings before extracting.',
      'validation'
    );
  }

  let response: Response;
  try {
    response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        transcript: trimmedTranscript,
        sheetUrl: settings.sheetUrl.trim(),
      }),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new WebhookRequestError(
      'Could not reach the n8n webhook. Please check your internet connection, confirm the webhook workflow is active, and verify CORS is enabled on the n8n Webhook node.',
      'network'
    );
  }

  const responseText = await response.text();

  if (!response.ok) {
    const snippet = responseText.trim().slice(0, 160);
    throw new WebhookRequestError(
      snippet
        ? `The webhook responded with status ${response.status}: ${snippet}`
        : `The webhook responded with HTTP status ${response.status}. Please check that your n8n workflow is active.`,
      'http'
    );
  }

  if (!responseText.trim()) {
    throw new WebhookRequestError(
      'The webhook returned an empty response. Make sure the n8n workflow sends back JSON.',
      'parse'
    );
  }

  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(responseText);
  } catch {
    // Allow parseWebhookResponse to handle fenced/plain JSON text strings too
    parsedRaw = responseText;
  }

  try {
    const result = parseWebhookResponse(parsedRaw);
    return {
      summary: result.summary,
      tasks: sortTasks(result.tasks),
    };
  } catch (err) {
    if (err instanceof WebhookParseError) {
      throw new WebhookRequestError(err.message, 'parse');
    }
    throw new WebhookRequestError(
      'We received a response from the webhook, but could not read the tasks format.',
      'parse'
    );
  }
}
