import { render, screen } from "@testing-library/react";
import { Tool, ToolHeader, ToolContent, ToolInput } from "@/components/ai-elements/tool";

describe("Tool", () => {
  it("renders tool header with status badge", () => {
    render(
      <Tool>
        <ToolHeader
          type={"tool-click_element" as `tool-${string}`}
          state="approval-requested"
        />
        <ToolContent>
          <ToolInput input={{ elementId: "e25" }} />
        </ToolContent>
      </Tool>,
    );

    expect(screen.getByText("click_element")).toBeInTheDocument();
    expect(screen.getByText("Awaiting Approval")).toBeInTheDocument();
  });
});
