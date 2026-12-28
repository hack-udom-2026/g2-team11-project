// ตัวช่วยหลักสำหรับรัน integration test: แบนเดิล Worker (แบบเดียวกับ wrangler) แล้วรันใน miniflare
// ไม่ต้องเปิดเซิร์ฟเวอร์จริง — workerd รันในโปรเซสเดียวกันกับ test ผ่าน miniflare
//
// หมายเหตุสำคัญ 2 ข้อ (บทเรียนจากการทำให้รันได้จริง):
// 1. bundle ต้องอยู่ "ใน" โปรเจกต์ เพราะ workerd ห้าม path ที่ต้องออกนอก root ด้วย ".."
// 2. express (ผ่าน debug) เรียก require('tty') ตอนรันไทม์ — ต้องใช้ unenv preset
//    แบบเดียวกับที่ wrangler ทำ (hybrid nodejs_compat) ไม่งั้นเจอ
//    "Dynamic require of tty is not supported"
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import * as esbuild from "esbuild";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";

const ROOT = path.resolve(import.meta.dirname, "../..");
const OUT_DIR = path.join(ROOT, "tests", ".tmp");
const nodeRequire = createRequire(import.meta.url);

const COMPATIBILITY_DATE = "2026-11-01";
const COMPATIBILITY_FLAGS = ["nodejs_compat"];

// เลียนแบบ wrangler: src/deployment-bundle/esbuild-plugins/hybrid-nodejs-compat.ts
function hybridNodejsCompatPlugin() {
  const REQUIRED_NODE_BUILTIN_NS = "node-built-in-modules";
  const REQUIRED_UNENV_ALIAS_NS = "required-unenv-alias";
  const UNENV_VIRTUAL_RE = /_virtual_unenv_global_polyfill-(.+)$/;
  const PREFIX = path.resolve(ROOT, "_virtual_unenv_global_polyfill-");

  return {
    name: "hybrid-nodejs_compat",
    async setup(build) {
      const { defineEnv } = await import("unenv");
      const { getCloudflarePreset, nonPrefixedNodeModules } = await import("@cloudflare/unenv-preset");
      const { alias, inject, external, polyfill } = defineEnv({
        presets: [
          getCloudflarePreset({ compatibilityDate: COMPATIBILITY_DATE, compatibilityFlags: COMPATIBILITY_FLAGS }),
          { alias: { debug: "debug" } },
        ],
        npmShims: true,
      }).env;
      const nodeJsModuleRegexp = new RegExp(`^(${nonPrefixedNodeModules.join("|")}|node:.+)$`);

      // require() ของ node builtin → แปลงเป็น virtual ESM ที่ import แล้ว re-export
      build.onResolve({ filter: nodeJsModuleRegexp }, (args) => {
        if (args.kind === "require-call") return { path: args.path, namespace: REQUIRED_NODE_BUILTIN_NS };
      });
      build.onLoad({ filter: /.*/, namespace: REQUIRED_NODE_BUILTIN_NS }, ({ path }) => ({
        contents: `import libDefault from '${path}'; module.exports = libDefault;`,
        loader: "js",
      }));

      // alias ของ unenv (เช่น tty → unenv/npm/tty) แก้ path ให้ถูก และรองรับ require-call ด้วย
      const aliasAbsolute = {};
      const nativeAliases = new Set();
      for (const [module, unresolvedAlias] of Object.entries(alias)) {
        if ((unresolvedAlias.startsWith("node:") || nonPrefixedNodeModules.includes(unresolvedAlias)) && external.includes(unresolvedAlias)) {
          aliasAbsolute[module] = unresolvedAlias;
          nativeAliases.add(module);
          continue;
        }
        try { aliasAbsolute[module] = nodeRequire.resolve(unresolvedAlias); } catch (e) {}
      }
      const UNENV_ALIAS_RE = new RegExp(`^(${Object.keys(aliasAbsolute).join("|")})$`);
      build.onResolve({ filter: UNENV_ALIAS_RE }, (args) => {
        const unresolvedAlias = alias[args.path];
        if (args.kind === "require-call" && (unresolvedAlias.startsWith("unenv/npm/") || unresolvedAlias.startsWith("unenv/mock/"))) {
          return { path: args.path, namespace: REQUIRED_UNENV_ALIAS_NS };
        }
        return { path: aliasAbsolute[args.path], external: nativeAliases.has(args.path) };
      });
      build.onLoad({ filter: /.*/, namespace: REQUIRED_UNENV_ALIAS_NS }, ({ path }) => ({
        contents:
          `import * as esm from '${path}';\n` +
          `module.exports = Object.entries(esm).filter(([k]) => k !== 'default')` +
          `.reduce((cjs, [k, value]) => Object.defineProperty(cjs, k, { value, enumerable: true }),` +
          ` 'default' in esm ? esm.default : {});`,
        loader: "js",
      }));

      // inject/polyfill global ของ node (process, Buffer ฯลฯ) แบบเดียวกับ wrangler
      const injectsByModule = new Map();
      const virtualPathToSpecifier = new Map();
      for (const [injectedName, moduleSpecifier] of Object.entries(inject)) {
        const [module, exportName, importName] = Array.isArray(moduleSpecifier)
          ? [moduleSpecifier[0], moduleSpecifier[1], moduleSpecifier[1]]
          : [moduleSpecifier, "default", "defaultExport"];
        if (!injectsByModule.has(module)) {
          injectsByModule.set(module, []);
          virtualPathToSpecifier.set(PREFIX + module.replaceAll("/", "-"), module);
        }
        injectsByModule.get(module).push({ injectedName, exportName, importName });
      }
      build.initialOptions.inject = [
        ...(build.initialOptions.inject ?? []),
        ...virtualPathToSpecifier.keys(),
        ...polyfill.map((m) => nodeRequire.resolve(m)),
      ];
      build.onResolve({ filter: UNENV_VIRTUAL_RE }, ({ path }) => ({ path }));
      build.onLoad({ filter: UNENV_VIRTUAL_RE }, ({ path }) => {
        const module = virtualPathToSpecifier.get(path);
        const injects = injectsByModule.get(module) || [];
        return {
          contents:
            `import { ${injects.map(({ exportName, importName }) =>
              importName === exportName ? exportName : `${exportName} as ${importName}`).join(", ")} } from "${module}";\n` +
            injects.map(({ injectedName, importName }) => `globalThis.${injectedName} = ${importName};`).join("\n"),
        };
      });
    },
  };
}

export async function bootWorker(options = {}) {
  mkdirSync(OUT_DIR, { recursive: true });
  const bundlePath = path.join(OUT_DIR, "worker-bundle.mjs");
  // แบนเดิลแบบเดียวกับที่ wrangler ทำก่อน deploy (esbuild + cloudflare:* เป็น external + unenv preset)
  await esbuild.build({
    entryPoints: [path.join(ROOT, "api/index.js")],
    bundle: true,
    format: "esm",
    platform: "node",
    outfile: bundlePath,
    external: ["cloudflare:node", "cloudflare:workers"],
    plugins: [hybridNodejsCompatPlugin()],
    logLevel: "silent",
  });
  const mfOptions = {
    modulesRoot: OUT_DIR,
    modules: [{ type: "ESModule", path: bundlePath }],
    compatibilityDate: COMPATIBILITY_DATE,
    compatibilityFlags: COMPATIBILITY_FLAGS,
    d1Databases: { DB: options.databaseId || "test-d1" },
    bindings: { APP_ORIGIN: "http://localhost", ...(options.bindings || {}) },
  };
  if (options.persistenceDir) mfOptions.resourcePersistencePath = options.persistenceDir;
  const mf = new Miniflare(convertV4MiniflareOptions(mfOptions));
  const api = async (pathname, { method = "GET", cookie, body, origin = "http://localhost" } = {}) => {
    const headers = {};
    if (cookie) headers.Cookie = cookie;
    if (method !== "GET" && method !== "HEAD" && origin) headers.Origin = origin;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const res = await mf.dispatchFetch("http://localhost/api" + pathname, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const rawCookies = typeof res.headers.getSetCookie === "function"
      ? res.headers.getSetCookie()
      : [res.headers.get("set-cookie") || ""];
    let sessionCookie = null;
    for (const raw of rawCookies) {
      const m = String(raw || "").match(/(?:^|,\s*)(session_token=[^;]+)/);
      if (m && !m[1].endsWith("=")) sessionCookie = m[1];
    }
    if (res.status === 204) return { status: 204, data: null, sessionCookie };
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data, sessionCookie };
  };
  return {
    mf,
    api,
    async dispose() { await mf.dispose(); },
  };
}
