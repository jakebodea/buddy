import { fireEvent, render, screen } from "@testing-library/react";
import { SettingsForm } from "@/components/settings-form";
import type { BuddySettings } from "@/lib/types";

describe("SettingsForm", () => {
  it("emits changes and save actions", () => {
    const initial: BuddySettings = {
      openAiApiKey: "",
      defaultModel: "gpt-5.4-mini",
      debugMode: true,
    };

    const handleChange = vi.fn();
    const handleSave = vi.fn();

    render(
      <SettingsForm
        settings={initial}
        onChange={handleChange}
        onSave={handleSave}
      />,
    );

    fireEvent.change(screen.getByLabelText("OpenAI API key"), {
      target: { value: "sk-test" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save settings" }));

    expect(handleChange).toHaveBeenCalled();
    expect(handleSave).toHaveBeenCalledTimes(1);
  });
});
