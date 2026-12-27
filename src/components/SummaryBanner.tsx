import type { TaskStats } from '../types';

interface SummaryBannerProps {
  summary: string;
  stats: TaskStats;
}

export function SummaryBanner({ summary, stats }: SummaryBannerProps) {
  const metricItems = [
    {
      label: 'Total Tasks',
      value: stats.total,
      valueClass: 'text-[#1F241D]',
      caption:
        stats.completed > 0 ? `${stats.completed} done` : 'Extracted items',
    },
    {
      label: 'Urgent · Within 24h',
      value: stats.urgent,
      valueClass: stats.urgent > 0 ? 'text-[#B84A32]' : 'text-[#586054]',
      caption: stats.urgent > 0 ? 'Due within 24 hours' : 'None flagged',
    },
    {
      label: 'Emails Triggered',
      value: stats.emailsTriggered,
      valueClass: stats.emailsTriggered > 0 ? 'text-[#4480B5]' : 'text-[#586054]',
      caption:
        stats.emailsTriggered > 0 ? 'Notifications triggered' : 'No emails triggered',
    },
    {
      label: 'Needs Review',
      value: stats.needsReview,
      valueClass: stats.needsReview > 0 ? 'text-[#9A6316]' : 'text-[#586054]',
      caption: stats.needsReview > 0 ? 'Missing or unclear details' : 'All clear',
    },
  ];

  return (
    <div
      data-testid="summary-banner"
      className="overflow-hidden rounded-2xl border border-[#DCE4D5] bg-white shadow-[0_1px_2px_rgba(31,36,29,0.03)]"
    >
      <div className="bg-[#F4F7F1] px-5 py-5 sm:px-7">
        <h2 className="text-sm font-semibold text-[#435238]">Summary</h2>
        <p className="mt-1.5 max-w-[72ch] text-[15px] leading-relaxed text-[#252B23]">
          {summary}
        </p>
      </div>

      <dl className="grid grid-cols-2 divide-y divide-[#EEECE5] border-t border-[#E5E8E0] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {metricItems.map((item) => (
          <div key={item.label} className="px-5 py-4 sm:px-6">
            <dt className="text-xs font-medium text-[#586054]">{item.label}</dt>
            <dd
              className={`mt-1 font-display text-2xl font-semibold tracking-tight tabular-nums ${item.valueClass}`}
            >
              {item.value}
            </dd>
            <p className="mt-0.5 text-xs text-[#788073]">{item.caption}</p>
          </div>
        ))}
      </dl>
    </div>
  );
}
