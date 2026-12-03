import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Conjugation data for the second-source check; loaded at run time on the server, never bundled.
  serverExternalPackages: ["french-verbs", "german-verbs"],
  experimental: {
    // Build workers. Next starts one per processor less one, and on Runflare's builder (80 processors) 79 workers
    // ran the build container out of memory on 2 Dec 2026 (DECISIONS.md). Two keep the build within memory.
    cpus: 2,
    // The staging gate (src/proxy.ts) buffers request bodies; a text's audio file can pass 10 MB.
    proxyClientMaxBodySize: "16mb",
    // A Server Action may carry a few MB (a long text of the general settings, like the terms).
    serverActions: { bodySizeLimit: "4mb" },
    // A page fetched ahead of the click (the other language tab, a panel menu item under the pointer) is
    // kept one minute, not five: another teacher's change shows up soon. Pages fetched on the click are
    // never kept (the default), because the learner app must show a left-half-way exam as it is now.
    staleTimes: { static: 60 },
  },
  // Panel pages that went when the panel stopped making and editing content (owner, 3 Dec 2026): old links open «خانه».
  async redirects() {
    const gone = ["create", "batches", "order", "dashboard", "content", "audio", "publish", "review", "resolve"];
    return gone.map((page) => ({
      source: `/admin/${page}/:rest*`,
      destination: "/admin",
      permanent: false,
    }));
  },
};

export default nextConfig;
