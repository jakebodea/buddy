import { defineManifest } from "@crxjs/vite-plugin";

export default defineManifest({
  manifest_version: 3,
  name: "Buddy",
  description: "An AI browsing buddy that understands and interacts with the page for you.",
  version: "0.1.0",
  action: {
    default_title: "Toggle Buddy",
  },
  background: {
    service_worker: "src/background/service-worker.ts",
    type: "module",
  },
  options_page: "src/entrypoints/dev/index.html",
  permissions: ["activeTab", "storage", "scripting"],
  web_accessible_resources: [
    {
      resources: ["src/entrypoints/overlay/index.html", "assets/*"],
      matches: ["<all_urls>"],
    },
  ],
});
