import { fireEvent, render, screen } from "@testing-library/react";
import { ToolCard } from "@/components/ai-elements/tool";

describe("ToolCard", () => {
  it("renders approval actions for approval-requested tools", () => {
    const approve = vi.fn();
    const deny = vi.fn();

    render(
      <ToolCard
        name="click_element"
        state="approval-requested"
        input={{ elementId: "e25" }}
        onApprove={approve}
        onDeny={deny}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    fireEvent.click(screen.getByRole("button", { name: "Deny" }));

    expect(approve).toHaveBeenCalledTimes(1);
    expect(deny).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Awaiting approval")).toBeInTheDocument();
  });
});
