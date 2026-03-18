import { createPageSnapshot, isRenderedElement } from "@/bridge/serializer";

function mockRect(element: Element, rect: Partial<DOMRect>) {
  Object.defineProperty(element, "getBoundingClientRect", {
    configurable: true,
    value: () =>
      ({
        top: rect.top ?? 0,
        left: rect.left ?? 0,
        width: rect.width ?? 100,
        height: rect.height ?? 24,
        right: (rect.left ?? 0) + (rect.width ?? 100),
        bottom: (rect.top ?? 0) + (rect.height ?? 24),
        x: rect.left ?? 0,
        y: rect.top ?? 0,
        toJSON: () => ({}),
      }) satisfies DOMRect,
  });
}

describe("createPageSnapshot", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    mockRect(document.body, { top: 0, left: 0, width: 1280, height: 720 });
  });

  it("keeps meaningful rendered elements in DOM order", () => {
    document.body.innerHTML = `
      <main>
        <h1>Checkout</h1>
        <p>Review your cart</p>
        <button>Continue</button>
      </main>
    `;

    const elements = Array.from(document.querySelectorAll("body *"));
    elements.forEach((element, index) => {
      mockRect(element, { top: index * 32 + 10, left: 20 });
    });

    const snapshot = createPageSnapshot(7);

    expect(snapshot.elements.map((element) => element.id)).toEqual([
      "e1",
      "e2",
      "e3",
      "e4",
    ]);
    expect(snapshot.markdownLikeView).toContain("# [e2] Checkout");
    expect(snapshot.markdownLikeView).toContain("[e3] Review your cart");
    expect(snapshot.markdownLikeView).toContain("- [e4] button: Continue");
  });

  it("includes accessible labels for form controls", () => {
    document.body.innerHTML = `
      <form>
        <label for="email">Email address</label>
        <input id="email" type="email" />
      </form>
    `;

    const elements = Array.from(document.querySelectorAll("body *"));
    elements.forEach((element, index) => {
      mockRect(element, { top: index * 24 + 10, left: 12 });
    });

    const snapshot = createPageSnapshot(9);
    const input = snapshot.elements.find((element) => element.tagName === "input");

    expect(input?.label).toBe("Email address");
    expect(snapshot.markdownLikeView).toContain("input(email): Email address");
  });

  it("stamps described elements with Buddy ids for later tool execution", () => {
    document.body.innerHTML = `
      <main>
        <button>Continue</button>
      </main>
    `;

    const elements = Array.from(document.querySelectorAll("body *"));
    elements.forEach((element, index) => {
      mockRect(element, { top: index * 32 + 10, left: 20 });
    });

    const snapshot = createPageSnapshot(3);
    const button = document.querySelector("button");

    expect(button?.getAttribute("data-buddy-element-id")).toBe("e2");
    expect(button?.getAttribute("data-buddy-snapshot-id")).toBe(snapshot.snapshotId);
  });

  it("filters hidden content from the snapshot", () => {
    document.body.innerHTML = `
      <div hidden>Secret</div>
      <button>Visible</button>
    `;

    const hidden = document.querySelector("div");
    const button = document.querySelector("button");

    if (!hidden || !button) {
      throw new Error("Fixture elements missing");
    }

    mockRect(hidden, { top: 10, left: 10, width: 100, height: 20 });
    mockRect(button, { top: 40, left: 10, width: 100, height: 20 });

    const snapshot = createPageSnapshot(null);

    expect(snapshot.markdownLikeView).not.toContain("Secret");
    expect(snapshot.markdownLikeView).toContain("Visible");
    expect(isRenderedElement(button as HTMLElement)).toBe(true);
    expect(isRenderedElement(hidden as HTMLElement)).toBe(false);
  });
});
