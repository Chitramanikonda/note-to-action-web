import { RotateCcw, X } from 'lucide-react';
import type { AppSettings } from '../types';
import { DEFAULT_SETTINGS } from '../data/samples';

interface SettingsPanelProps {
  settings: AppSettings;
  onChange: (next: AppSettings) => void;
  onReset: () => void;
  onClose: () => void;
}

export function SettingsPanel({
  settings,
  onChange,
  onReset,
  onClose,
}: SettingsPanelProps) {
  const isModified =
    settings.webhookUrl !== DEFAULT_SETTINGS.webhookUrl ||
    settings.sheetUrl !== DEFAULT_SETTINGS.sheetUrl;

  return (
    <section
      id="webhook-settings-panel"
      aria-label="Webhook and Google Sheet settings"
      className="mb-8 rounded-2xl border border-[#E5E2D9] bg-white p-6 shadow-[0_1px_2px_rgba(31,36,29,0.03)]"
    >
      <div className="mb-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#1F241D]">
            Connection Settings
          </h2>
          <p className="mt-0.5 text-sm text-[#586054]">
            Configure your n8n webhook endpoint and contact lookup Google Sheet.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#586054] transition-colors hover:bg-[#F3F1EA] hover:text-[#1F241D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58694B]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="grid gap-5">
        <div>
          <label
            htmlFor="settings-webhook-url"
            className="mb-1.5 block text-sm font-medium text-[#1F241D]"
          >
            Webhook URL (POST)
          </label>
          <input
            id="settings-webhook-url"
            type="url"
            value={settings.webhookUrl}
            onChange={(e) =>
              onChange({ ...settings, webhookUrl: e.target.value })
            }
            placeholder="https://your-instance.app.n8n.cloud/webhook/extract-tasks"
            className="w-full rounded-xl border border-[#D8D4C9] bg-[#FAF9F6] px-3.5 py-2.5 font-mono text-xs text-[#1F241D] transition-colors placeholder:text-[#8E9589] focus:border-[#58694B] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#58694B]/15 sm:text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="settings-sheet-url"
            className="mb-1.5 block text-sm font-medium text-[#1F241D]"
          >
            Google Sheet URL (EmailDB)
          </label>
          <input
            id="settings-sheet-url"
            type="url"
            value={settings.sheetUrl}
            onChange={(e) =>
              onChange({ ...settings, sheetUrl: e.target.value })
            }
            placeholder="https://docs.google.com/spreadsheets/d/..."
            className="w-full rounded-xl border border-[#D8D4C9] bg-[#FAF9F6] px-3.5 py-2.5 font-mono text-xs text-[#1F241D] transition-colors placeholder:text-[#8E9589] focus:border-[#58694B] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#58694B]/15 sm:text-sm"
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEECE5] pt-4">
        <button
          type="button"
          onClick={onReset}
          disabled={!isModified}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-[#586054] transition-colors hover:bg-[#F3F1EA] hover:text-[#1F241D] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58694B]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset defaults
        </button>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center justify-center rounded-lg bg-[#EEF2EA] px-4 py-2 text-sm font-medium text-[#3F4E35] transition-colors hover:bg-[#E1E8DB] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#58694B]"
        >
          Done
        </button>
      </div>
    </section>
  );
}
