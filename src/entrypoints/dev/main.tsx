import { createRoot } from "react-dom/client";
import { BuddyApp } from "@/app/BuddyApp";
import "@/styles/globals.css";

function DevApp() {
  const search = new URLSearchParams(window.location.search);
  const rawTabId = search.get("tabId");
  const initialTabId = rawTabId ? Number.parseInt(rawTabId, 10) : null;

  return (
    <BuddyApp
      initialTabId={initialTabId}
      onClose={() => {
        void chrome.windows.getCurrent().then((windowInfo) => {
          if (windowInfo.id) {
            void chrome.windows.remove(windowInfo.id);
          }
        });
      }}
    />
  );
}

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Buddy app root was not found.");
}

createRoot(rootElement).render(<DevApp />);
