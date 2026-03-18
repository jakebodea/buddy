import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { BuddySettings } from "@/lib/types";

export function SettingsForm({
  settings,
  onChange,
  onSave,
  saving,
}: {
  settings: BuddySettings;
  onChange: (settings: BuddySettings) => void;
  onSave: () => void;
  saving?: boolean;
}) {
  return (
    <div className="space-y-4 rounded-[28px] border border-[rgba(15,23,42,0.08)] bg-white/90 p-5 shadow-sm">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Buddy Settings</h2>
        <p className="mt-1 text-sm text-slate-500">
          BYO OpenAI key for local extension use only.
        </p>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="api-key">OpenAI API key</Label>
        <Input
          id="api-key"
          type="password"
          value={settings.openAiApiKey}
          onChange={(event) =>
            onChange({ ...settings, openAiApiKey: event.target.value })
          }
          placeholder="sk-..."
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="model-id">Model</Label>
        <Input
          id="model-id"
          value={settings.defaultModel}
          onChange={(event) =>
            onChange({ ...settings, defaultModel: event.target.value })
          }
        />
      </div>
      <label className="flex items-center gap-3 rounded-2xl bg-[rgba(15,23,42,0.04)] px-3 py-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={settings.debugMode}
          onChange={(event) =>
            onChange({ ...settings, debugMode: event.target.checked })
          }
        />
        Enable local debug traces
      </label>
      <Button onClick={onSave} disabled={saving} type="button">
        {saving ? "Saving..." : "Save settings"}
      </Button>
    </div>
  );
}
