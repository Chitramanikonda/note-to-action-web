export type TaskPriority = 'high' | 'medium' | 'low';

export type TaskUrgency = 'needs immediate attention' | 'normal';

export type TaskFilter = 'all' | 'urgent' | 'needs_review' | 'completed';

export type EmailNotificationStatus = 'drafted' | 'queued' | 'sent' | 'failed';

export interface EmailAction {
  should_send: boolean;
  to: string;
  subject: string;
  body: string;
  status?: EmailNotificationStatus;
}

export interface TaskItem {
  id: string;
  title: string;
  owner: string;
  email: string;
  phone: string;
  due_date: string | null;
  priority: TaskPriority;
  urgency: TaskUrgency;
  source_quote: string;
  needs_review: boolean;
  completed: boolean;
  email_action?: EmailAction;
}

export interface ExtractionResult {
  summary: string;
  tasks: TaskItem[];
}

export interface AppSettings {
  webhookUrl: string;
  sheetUrl: string;
}

export interface TaskStats {
  total: number;
  urgent: number;
  emailsTriggered: number;
  needsReview: number;
  completed: number;
}

export interface SampleTranscript {
  id: string;
  label: string;
  description: string;
  transcript: string;
}
