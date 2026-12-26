import { Miniflare, convertV4MiniflareOptions } from "miniflare";

async function tryBoot(label, opts) {
  try {
    const mf = new Miniflare(convertV4MiniflareOptions(opts));
    const res = await mf.dispatchFetch("http://localhost/api/health");
    console.log(`✔ ${label} → ${res.status} ${await res.text()}`.slice(0, 120));
    await mf.dispose();
  } catch (e) {
    console.log(`✖ ${label} → ${e.message.slice(0, 300)}`);
    if (e.cause) console.log("   cause:", String(e.cause).slice(0, 300));
  }
}

await tryBoot("plain service worker", {
  script: `export default { fetch() { return new Response("hi"); } }`,
  modules: true,
  compatibilityDate: "2026-11-01",
});

await tryBoot("esm module worker + d1", {
  modules: [{ type: "ESModule", path: "/tmp/opencode/lu-tests/mini.mjs" }],
  compatibilityDate: "2026-11-01",
  d1Databases: { DB: "test-d1" },
});

await tryBoot("node:http + httpServerHandler", {
  modules: [{ type: "ESModule", path: "/tmp/opencode/lu-tests/nodetest.mjs" }],
  compatibilityDate: "2026-11-01",
  compatibilityFlags: ["nodejs_compat"],
  d1Databases: { DB: "test-d1" },
});

await tryBoot("full bundle (no explicit nodejs_compat)", {
  modules: [{ type: "ESModule", path: "/tmp/opencode/worker-bundle.js" }],
  compatibilityDate: "2026-11-01",
  d1Databases: { DB: "test-d1" },
});

await tryBoot("full bundle (nodejs_compat)", {
  modules: [{ type: "ESModule", path: "/tmp/opencode/worker-bundle.js" }],
  compatibilityDate: "2026-11-01",
  compatibilityFlags: ["nodejs_compat"],
  d1Databases: { DB: "test-d1" },
});
