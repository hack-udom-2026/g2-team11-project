// Phase 5 — preview database + full route/API/role/language/theme/mobile verification
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, rmSync } from "node:fs";
import path from "node:path";
import { bootWorker } from "./helpers/worker.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const ADMIN_PASSWORD = "test-admin-" + crypto.randomUUID();
const RUN = Date.now().toString(36);
const TEST_PASSWORD = "preview-pass-" + RUN;

function loadTranslateText() {
  const src = readFileSync(path.join(ROOT, "webpage/script.js"), "utf8");
  const dictStart = src.indexOf("const I18N_EN = {");
  const dictEnd = src.indexOf("\n};", dictStart) + 3;
  const assignStart = src.indexOf("Object.assign(I18N_EN, {");
  const assignEnd = src.indexOf("\n});", assignStart) + 4;
  const funcStart = src.indexOf("const I18N_KEYS =");
  const funcEnd = src.indexOf("\nconst i18nTextOrig", funcStart);
  const code = `let currentLang='en';\n${src.slice(dictStart, dictEnd)}\n${src.slice(assignStart, assignEnd)}\n${src.slice(funcStart, funcEnd)}\nexport { translateText };`;
  return import("data:text/javascript;base64," + Buffer.from(code).toString("base64"));
}

test("Phase 5 — preview: fresh separate database, every page API, roles, language, theme and mobile", async (t) => {
  const persistDir = path.join(ROOT, "tests/.tmp", "preview-" + RUN);
  const boot = () => bootWorker({
    bindings: { ADMIN_PASSWORD, SEED_DEMO: "true" },
    persistenceDir: persistDir,
  });
  let worker = await boot();
  t.after(async () => {
    try { await worker.dispose(); } catch (err) {}
    try { rmSync(persistDir, { recursive: true, force: true }); } catch (err) {}
  });
  const { api } = worker;

  await t.test("preview DB: seed demo + หน้า/API หลักของผู้ใช้ทั้งหมดตอบ 200", async () => {
    const health = await api("/health");
    assert.equal(health.status, 200);
    const nat = await api("/auth/login", { method: "POST", body: { username: "nat", password: "1234" } });
    assert.equal(nat.status, 200, "preview ต้องมีบัญชีเดโม nat");
    const cookie = nat.sessionCookie;
    const paths = [
      "/me", "/profile", "/me/progress", "/me/activity", "/quests", "/quests/1", "/skills",
      "/skill-preferences", "/rewards", "/achievements", "/wallet", "/purchases", "/library",
      "/products", "/products/1", "/companion", "/community/overview", "/leaderboard",
      "/friends", "/follows", "/groups", "/groups/1", "/groups/1/posts",
      "/posts?feed=latest&limit=10", "/posts/1", "/posts/1/comments",
      "/users/search?q=nat", "/profiles/nat",
    ];
    for (const p of paths) {
      const r = await api(p, { cookie });
      assert.equal(r.status, 200, "GET " + p + " should be 200 in preview");
    }
    const feed = await api("/posts?feed=latest&limit=10", { cookie });
    assert.ok(feed.data.length > 0, "preview seed ต้องมีโพสต์ตัวอย่าง");
    const quests = await api("/quests", { cookie });
    assert.ok(quests.data.length > 0, "preview seed ต้องมีเควสตัวอย่าง");
    const products = await api("/products", { cookie });
    assert.ok(products.data.length > 0, "preview seed ต้องมีสินค้าตัวอย่าง");
  });

  await t.test("preview DB: แอดมินเข้าได้ทุกหน้า/API และผู้ใช้ธรรมดาได้ 403", async () => {
    const admin = await api("/auth/login", { method: "POST", body: { username: "admin", password: ADMIN_PASSWORD } });
    assert.equal(admin.status, 200);
    const adminPaths = [
      "/admin/stats", "/admin/attempts?paginated=1&status=all", "/admin/users?paginated=1",
      "/admin/posts?paginated=1&status=all", "/admin/comments?paginated=1&status=all",
      "/admin/products?paginated=1&status=all", "/admin/guardian-pending",
      "/admin/audit-logs?paginated=1",
    ];
    for (const p of adminPaths) {
      const r = await api(p, { cookie: admin.sessionCookie });
      assert.equal(r.status, 200, "GET " + p + " should be 200 for admin");
    }
    const stats = await api("/admin/stats", { cookie: admin.sessionCookie });
    assert.ok(stats.data.users >= 4 && stats.data.quests > 0 && stats.data.products > 0);
    const nat = await api("/auth/login", { method: "POST", body: { username: "nat", password: "1234" } });
    for (const p of ["/admin/stats", "/admin/users?paginated=1", "/admin/audit-logs?paginated=1"]) {
      const r = await api(p, { cookie: nat.sessionCookie });
      assert.equal(r.status, 403, "regular user must get 403 on " + p);
    }
    const anon = await api("/me");
    assert.equal(anon.status, 401, "unauthenticated must get 401");
  });

  await t.test("preview DB: รีสตาร์ท Worker ด้วยฐานเดิมไม่ล้างข้อมูล/ไม่ reset รหัส", async () => {
    const keepUser = "pvkeep_" + RUN;
    const reg = await api("/auth/register", {
      method: "POST", body: { username: keepUser, password: TEST_PASSWORD },
    });
    assert.equal(reg.status, 201, JSON.stringify(reg.data));
    await api("/me/onboarding", {
      method: "POST", cookie: reg.sessionCookie,
      body: { display_name: "Preview Keep", birthdate: "2000-01-01", interests: [] },
    });
    await worker.dispose();
    worker = await boot();
    const login = await worker.api("/auth/login", {
      method: "POST", body: { username: keepUser, password: TEST_PASSWORD },
    });
    assert.equal(login.status, 200, "preview DB ต้องเก็บผู้ใช้เดิมหลังรีสตาร์ท");
    const nat = await worker.api("/auth/login", { method: "POST", body: { username: "nat", password: "1234" } });
    assert.equal(nat.status, 200, "seed ต้องไม่ reset/ทำรหัสบัญชีเดิมพัง");
  });

  await t.test("หน้าเว็บ: ทุก hash route มี handler และลิงก์ภายในไม่ชี้ไปหน้าที่ไม่มี", () => {
    const html = readFileSync(path.join(ROOT, "webpage/index.html"), "utf8");
    const js = readFileSync(path.join(ROOT, "webpage/script.js"), "utf8");
    const routeNames = new Set();
    for (const m of js.matchAll(/ROUTES\.([a-zA-Z0-9_-]+)\s*=/g)) routeNames.add(m[1]);
    for (const m of js.matchAll(/ROUTES\["([^"]+)"\]\s*=/g)) routeNames.add(m[1]);
    const required = [
      "login", "register", "onboarding", "terms", "privacy", "contact", "dashboard", "quests",
      "quest", "quest-create", "skills", "profile", "companion", "world", "community", "messages",
      "leaderboard", "market", "product", "creator", "wallet", "achievements", "settings", "admin",
    ];
    for (const name of required) assert.ok(routeNames.has(name), "missing ROUTES." + name);
    const publicRoutes = new Set(["login", "register", "onboarding", "terms", "privacy", "contact"]);
    for (const m of html.matchAll(/href="#\/([a-z-]+)"/g)) {
      const name = m[1];
      assert.ok(routeNames.has(name), "footer/nav link points to missing route: " + name);
    }
    for (const name of publicRoutes) assert.ok(routeNames.has(name));
    for (const asset of ["style.css", "script.js", "og-image.png", "fonts/Anuphan-VariableFont_wght.woff2", "fonts/Anuphan-Latin-VariableFont_wght.woff2"]) {
      assert.ok(existsSync(path.join(ROOT, "webpage", asset)), "missing static asset " + asset);
    }
    const headers = readFileSync(path.join(ROOT, "webpage/_headers"), "utf8");
    for (const h of ["Content-Security-Policy", "X-Content-Type-Options", "X-Frame-Options", "Referrer-Policy", "Permissions-Policy"]) {
      assert.ok(headers.includes(h), "missing static header " + h);
    }
  });

  await t.test("ภาษา: translateText ไม่ตัดกลางคำไทยและแปล UI หลักได้", async () => {
    const { translateText } = await loadTranslateText();
    assert.equal(translateText("สำหรับ"), "สำหรับ", "must not corrupt Thai word middle");
    assert.equal(translateText("รับเควสนี้"), "Accept quest");
    assert.equal(translateText("ดูทั้งหมด"), "View all");
    assert.equal(translateText("Nova AI (เดโม)"), "Nova AI (Demo)");
    assert.equal(translateText("ตัวอย่าง (เดโม)"), "Sample (Demo)");
    const js = readFileSync(path.join(ROOT, "webpage/script.js"), "utf8");
    assert.ok(/LANG_STORAGE_KEY/.test(js) && /localStorage\.setItem\(LANG_STORAGE_KEY/.test(js));
    assert.ok(/document\.documentElement\.lang/.test(js));
  });

  await t.test("ธีมและมือถือ: 3 ธีม + light/dark + breakpoint 360 + touch targets", () => {
    const css = readFileSync(path.join(ROOT, "webpage/style.css"), "utf8");
    const html = readFileSync(path.join(ROOT, "webpage/index.html"), "utf8");
    const js = readFileSync(path.join(ROOT, "webpage/script.js"), "utf8");
    for (const theme of ["sapphire", "emerald", "copper"]) {
      assert.ok(new RegExp(`body\\[data-theme="${theme}"\\]`).test(css), "missing theme " + theme);
    }
    assert.ok(/body\[data-mode="light"\]/.test(css), "missing light mode styles");
    assert.ok(/document\.body\.dataset\.mode/.test(js), "missing mode switch");
    assert.ok(/document\.body\.dataset\.theme/.test(js), "missing theme switch");
    assert.ok(/<meta name="viewport"[^>]*width=device-width/.test(html));
    assert.ok(/@media \(max-width: 360px\)/.test(css), "missing 360px breakpoint");
    assert.ok(/prefers-reduced-motion: reduce/.test(css), "missing reduced motion");
    assert.ok(!/\binfinite\b/.test(css), "infinite animation must be gone");
    assert.ok(/\.section-tabs a\s*\{[^}]*min-height:\s*44px/.test(css));
    assert.ok(/\.app-sidebar a\[data-side\]\s*\{[^}]*min-height:\s*44px/.test(css));
    assert.ok(/<a href="#\/quests" data-tab-group="home"/.test(html));
  });
});
