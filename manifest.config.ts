import { defineManifest } from "@crxjs/vite-plugin";

export default defineManifest({
  manifest_version: 3,
  name: "Buddy",
  description: "An AI browsing buddy that understands and interacts with the page for you.",
  version: "0.1.0",
  action: {
    default_title: "Toggle Buddy",
  },
  content_scripts: [
    {
      matches: ["<all_urls>"],
      js: ["src/bridge/page-bridge.ts"],
      run_at: "document_idle",
    },
  ],
  background: {
    service_worker: "src/background/service-worker.ts",
    type: "module",
  },
  options_page: "src/entrypoints/dev/index.html",
  permissions: ["activeTab", "storage", "scripting"],
  host_permissions: ["<all_urls>"],
});
