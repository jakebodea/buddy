import { ShieldCheckIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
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
    <div className="space-y-5">
      <Alert className="border-primary/15 bg-primary/5">
        <ShieldCheckIcon className="size-3.5 text-primary" />
        <AlertDescription className="text-xs">
          Your API key stays in extension storage on this machine.
        </AlertDescription>
      </Alert>

      <div className="grid gap-1.5">
        <Label htmlFor="api-key" className="text-xs">OpenAI API key</Label>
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

      <div className="grid gap-1.5">
        <Label htmlFor="model-id" className="text-xs">Model</Label>
        <Input
          id="model-id"
          value={settings.defaultModel}
          onChange={(event) =>
            onChange({ ...settings, defaultModel: event.target.value })
          }
        />
      </div>

      <Separator />

      <div className="flex items-center justify-between gap-3">
        <div className="space-y-0.5">
          <Label htmlFor="debug-mode" className="text-xs font-medium">
            Debug traces
          </Label>
          <p className="text-[11px] text-muted-foreground">
            Keep raw tool requests and responses.
          </p>
        </div>
        <Switch
          id="debug-mode"
          checked={settings.debugMode}
          onCheckedChange={(checked) =>
            onChange({ ...settings, debugMode: checked })
          }
        />
      </div>

      <Button onClick={onSave} disabled={saving} type="button" className="w-full">
        {saving ? "Saving..." : "Save settings"}
      </Button>
    </div>
  );
}
