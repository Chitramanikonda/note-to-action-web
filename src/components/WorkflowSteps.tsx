import { CheckCircle2, ChevronRight, ClipboardList, Sparkles } from 'lucide-react';

const STEPS = [
  {
    id: 'paste',
    title: 'Paste',
    description: 'Your conversation',
    icon: ClipboardList,
  },
  {
    id: 'extract',
    title: 'Extract',
    description: 'AI finds action items',
    icon: Sparkles,
  },
  {
    id: 'act',
    title: 'Act',
    description: 'Track and follow up',
    icon: CheckCircle2,
  },
] as const;

export function WorkflowSteps() {
  return (
    <section
      aria-label="How Note to Action works"
      className="mx-auto mb-7 max-w-[760px]"
    >
      <ol className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-0">
        {STEPS.map((step, index) => {
          const Icon = step.icon;
          const isLast = index === STEPS.length - 1;

          return (
            <li
              key={step.id}
              className={`flex items-center ${isLast ? 'sm:shrink-0' : 'sm:flex-1'}`}
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE4D5] bg-[#EEF3EA] text-[#4C5E40]"
                >
                  <Icon className="h-[18px] w-[18px] stroke-[1.9]" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-sm font-semibold leading-tight text-[#1F241D]">
                    {step.title}
                  </p>
                  <p className="mt-0.5 text-[13px] leading-snug text-[#5B6457]">
                    {step.description}
                  </p>
                </div>
              </div>

              {!isLast && (
                <div
                  aria-hidden="true"
                  className="mx-4 hidden flex-1 items-center sm:flex"
                >
                  <span className="h-px flex-1 bg-[#DCE2D6]" />
                  <ChevronRight className="-ml-1 h-3.5 w-3.5 shrink-0 text-[#AEB9A6]" />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
