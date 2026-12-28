// Static invariant test — สแกนซอร์สโค้ดจริงของโปรเจกต์
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".wrangler" || name === ".git" || name === "tests") continue;
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const productFiles = [
  ...walk(path.join(ROOT, "api")),
  ...walk(path.join(ROOT, "webpage")),
  path.join(ROOT, "README.md"),
  path.join(ROOT, "wrangler.jsonc"),
  path.join(ROOT, "package.json"),
  path.join(ROOT, ".env.example"),
].filter((p) => {
  try { readFileSync(p); return true; } catch (e) { return false; }
});

test("ไม่เหลือชื่อสกุลเงินเก่า LUC ในโค้ด/เอกสารของโปรเจกต์เลย", () => {
  const offenders = [];
  for (const file of productFiles) {
    const text = readFileSync(file, "utf8");
    if (/\bLUC\b/i.test(text)) offenders.push(path.relative(ROOT, file));
  }
  assert.deepEqual(offenders, [], `ยังเจอคำว่า LUC ใน: ${offenders.join(", ")}`);
});

test("xen_ledger_entries เป็น append-only — ห้ามมี UPDATE/DELETE ในโค้ด", () => {
  const src = readFileSync(path.join(ROOT, "api/index.js"), "utf8");
  assert.ok(!/UPDATE\s+xen_ledger_entries/i.test(src), "ห้าม UPDATE xen_ledger_entries");
  assert.ok(!/DELETE\s+FROM\s+xen_ledger_entries/i.test(src), "ห้าม DELETE FROM xen_ledger_entries");
});

test("progression_events เป็น append-only — ห้ามมี UPDATE/DELETE ในโค้ด", () => {
  const src = readFileSync(path.join(ROOT, "api/index.js"), "utf8");
  assert.ok(!/UPDATE\s+progression_events/i.test(src), "ห้าม UPDATE progression_events");
  assert.ok(!/DELETE\s+FROM\s+progression_events/i.test(src), "ห้าม DELETE FROM progression_events");
});

test("สกุลเงินภายในทุกที่ในหน้าเว็บเรียกว่า XEN ไม่ใช่เหรียญ/coins", () => {
  const js = readFileSync(path.join(ROOT, "webpage/script.js"), "utf8");
  assert.ok(!/เหรียญ/.test(js), "หน้าเว็บยังเรียกสกุลเงินว่า เหรียญ อยู่");
  assert.ok(!/u\.coins/.test(js), "frontend ยังอ่านฟิลด์เก่า u.coins");
  assert.ok(/XEN/.test(js), "frontend ต้องแสดงชื่อ XEN");
});

test("API ไม่มีเส้นทางไหนเขียน XEN จากการทำเควส (โค้ดฝั่งเซิร์ฟเวอร์)", () => {
  const src = readFileSync(path.join(ROOT, "api/index.js"), "utf8");
  // ทุกการเรียก postXen ต้องระบุ source จาก config เท่านั้น
  const calls = src.match(/postXen\(\{/g) || [];
  assert.ok(calls.length >= 1, "ต้องมีการใช้ postXen");
  const sources = [...src.matchAll(/source:\s*"([a-z_]+)"/g)].map((m) => m[1]);
  for (const s of sources) {
    assert.ok(!/quest/i.test(s), `postXen ใช้ source ต้องห้าม: ${s}`);
  }
});

test("ไฟล์ตั้งค่าสภาพแวดล้อมตัวอย่างมีอยู่และไม่มีคีย์จริงฝังในโค้ด", () => {
  const env = readFileSync(path.join(ROOT, ".env.example"), "utf8");
  assert.ok(/XEN|DATABASE|comment| Secret/i.test(env) || env.length > 0, ".env.example ต้องมีเนื้อหาอธิบาย");
  for (const file of productFiles.filter((f) => f.endsWith(".js"))) {
    const text = readFileSync(file, "utf8");
    assert.ok(!/(sk-[A-Za-z0-9]{20,}|AIza[A-Za-z0-9_-]{30,})/.test(text), `พบคีย์ลับฝังใน ${path.relative(ROOT, file)}`);
  }
});

test("UI upgrade: Anuphan, Liquid Glass แบบมี -webkit-, bottom tabs, language toggle, reduced motion", () => {
  const css = readFileSync(path.join(ROOT, "webpage/style.css"), "utf8");
  const html = readFileSync(path.join(ROOT, "webpage/index.html"), "utf8");
  const js = readFileSync(path.join(ROOT, "webpage/script.js"), "utf8");
  assert.ok(/Anuphan/.test(css), "ต้องประกาศฟอนต์ Anuphan");
  assert.ok(/@font-face/.test(css), "ต้องมี @font-face");
  assert.ok(/-webkit-backdrop-filter/.test(css), "ต้องมี -webkit-backdrop-filter");
  assert.ok(/prefers-reduced-motion/.test(css), "ต้องรองรับ prefers-reduced-motion");
  assert.ok(/id="bottomTabs"/.test(html), "ต้องมีแถบแท็บล่าง");
  assert.ok(/id="langToggle"/.test(html), "ต้องมีปุ่มสลับภาษา");
  assert.ok(/lang-toggle/.test(css), "ต้องมีสไตล์ปุ่มภาษา");
  assert.ok(/prefers-color-scheme/.test(js), "โหมดสีต้องตามเครื่อง");
  assert.ok(/\/auth\/google\/start/.test(js), "ต้องมีปุ่ม Google login");
  assert.ok(/setLanguage|applyI18n/.test(js), "ต้องมีระบบสองภาษา");
  assert.ok(/fxLevelUp|fxSkillUnlock/.test(js), "ต้องมีเอฟเฟกต์เลเวลอัป/ปลดล็อกสกิล");
  assert.ok(/section-tabs/.test(js), "ต้องมีเมนูย่อย 4 กลุ่ม");
  assert.ok(!/https?:\/\/(cdn|unpkg|cdnjs|fonts\.googleapis)/.test(html), "ห้ามใช้ CDN ภายนอกใน HTML");
  assert.ok(/aria-label="สลับโหมดสี"|id="modeToggle"/.test(html), "ต้องมีปุ่มสลับโหมดสี");
});

test("ทุกหน้ามีปุ่ม/ลิงก์นำทางหลักครบ 4 กลุ่ม และหน้า public แสดงเฉพาะชื่อเล่น", () => {
  const html = readFileSync(path.join(ROOT, "webpage/index.html"), "utf8");
  for (const group of ["home", "skills", "community", "market"]) {
    assert.ok(html.includes('data-tab-group="' + group + '"'), "missing bottom tab group " + group);
  }
  const api = readFileSync(path.join(ROOT, "api/index.js"), "utf8");
  assert.ok(api.includes('/api/auth/google/start'), "missing Google OAuth start route");
  assert.ok(api.includes('/api/admin/guardian-pending'), "missing guardian queue route");
  assert.ok(api.includes('/api/admin/posts/:id/moderate'), "missing post moderation route");
  assert.ok(api.includes('/api/admin/products/:id/moderate'), "missing product moderation route");
  assert.ok(/ageZoneFrom/.test(api), "missing age zone enforcement");
  assert.ok(/GOOGLE_CLIENT_ID/.test(api) && /GOOGLE_CLIENT_SECRET/.test(api), "missing Google secrets usage");
});

test("Motion system: view transitions, shared element names, stagger, reduced motion", () => {
  const css = readFileSync(path.join(ROOT, "webpage/style.css"), "utf8");
  const js = readFileSync(path.join(ROOT, "webpage/script.js"), "utf8");
  assert.ok(/document\.startViewTransition/.test(js), "ต้องใช้ View Transitions API");
  assert.ok(/animatePageContent/.test(js), "ต้องมี staggered entrance ต่อหน้า");
  assert.ok(/view-transition-name/.test(css), "ต้องมี shared element names");
  assert.ok(/--ease-spring/.test(css) && /--dur-base/.test(css), "ต้องมี motion tokens");
  assert.ok(/rippleOut/.test(css) && /ripple/.test(js), "ต้องมี ripple micro-interaction");
  assert.ok(/prefers-reduced-motion/.test(css), "ต้องลด motion ตามเครื่อง");
  assert.ok(/toast-progress/.test(css) && /toast-progress/.test(js), "ต้องมี toast progress animation");
});

test("Motion V5: directional view transitions, scroll choreography, shared header, SVG line draw", () => {
  const css = readFileSync(path.join(ROOT, "webpage/style.css"), "utf8");
  const js = readFileSync(path.join(ROOT, "webpage/script.js"), "utf8");
  assert.ok(/data-nav-motion="forward"/.test(css), "missing forward view transition");
  assert.ok(/data-nav-motion="back"/.test(css), "missing back view transition");
  assert.ok(/scroll-reveal/.test(css) && /observeScrollReveal/.test(js), "missing scroll choreography");
  assert.ok(/view-transition-name: page-head/.test(css), "missing shared page header morph");
  assert.ok(/drawPath/.test(css), "missing hero/auth SVG line draw animation");
  assert.ok(/navMotionKind/.test(js), "missing route direction calculation");
  assert.ok(/IntersectionObserver/.test(js) && /pageRevealObserver/.test(js), "missing scroll observer");
});

test("Motion V6: motion director, card morph, sliding pills, vt-pending, theme crossfade", () => {
  const css = readFileSync(path.join(ROOT, "webpage/style.css"), "utf8");
  const js = readFileSync(path.join(ROOT, "webpage/script.js"), "utf8");
  const html = readFileSync(path.join(ROOT, "webpage/index.html"), "utf8");
  assert.ok(/runMotionTransition/.test(js), "missing centralized motion director");
  assert.ok(/prepareContent/.test(js) && /vt-pending/.test(css), "missing pending content orchestration");
  assert.ok(/viewTransitionName = "morph-card"/.test(js) && /view-transition-group\(morph-card\)/.test(css), "missing card-to-detail shared morph");
  assert.ok(/view-transition-name: auth-visual/.test(css) && /view-transition-name: auth-card/.test(css), "missing auth shared elements");
  assert.ok(/view-transition-name: app-sidebar/.test(css) && /view-transition-name: mobile-tabs/.test(css), "missing persistent shell names");
  assert.ok(/class="side-pill"/.test(html) && /side-pill/.test(css) && /side-pill/.test(js), "missing sidebar sliding pill");
  assert.ok(/sub-pill/.test(js) && /\.sub-pill/.test(css), "missing section-tabs sliding pill");
  assert.ok(/theme-anim/.test(js) && /html\.theme-anim/.test(css), "missing theme color crossfade");
  assert.ok(/fx-ring/.test(js) && /\.fx-ring/.test(css), "missing level-up ring FX");
  assert.ok(/modeIconIn/.test(css) && /fx-out/.test(css), "missing micro icon / FX exit animation");
  assert.ok(/\.vt-pending, \.motion-item[\s\S]{0,220}animation: none/.test(css), "reduced motion must neutralize new motion");
});

test("Motion V7: surface motion signatures, ambient layers, pointer glow, richer FX and reduced motion", () => {
  const css = readFileSync(path.join(ROOT, "webpage/style.css"), "utf8");
  const js = readFileSync(path.join(ROOT, "webpage/script.js"), "utf8");
  assert.ok(/motionItemIn/.test(css) && /--mot-x/.test(css) && /\.item-row\.motion-item/.test(css), "missing per-surface motion signatures");
  assert.ok(/Math\.min\(i \* 26, 190\)/.test(js) && /Math\.min\(idx \* 32, 160\)/.test(js), "missing refined stagger timing");
  assert.ok(/cursor-glow/.test(js) && /\.cursor-glow/.test(css), "missing pointer halo");
  assert.ok(/glowDrift/.test(css) && /orbitSlow/.test(css) && /heroDotDrift/.test(css), "missing ambient motion layers");
  assert.ok(/fx-flash/.test(js) && /fx-sparks/.test(js) && /fxSkillOut/.test(css), "missing richer level-up/skill FX");
  assert.ok(/stackIn1/.test(css) && /barSheen/.test(css) && /tabIconPop/.test(css) && /authGlow/.test(css), "missing landing/auth detail choreography");
  assert.ok(/revealPartIn/.test(css) && /actionBtnIn/.test(css) && /pointIn/.test(css), "missing hero/reveal cascades");
  const tail = css.slice(css.lastIndexOf("V7 MOTION FINISH"));
  assert.ok(/prefers-reduced-motion: reduce/.test(tail) && /\.cursor-glow \{ display: none/.test(tail), "V7 must respect reduced motion");
});

test("Phase 2: landing UX, accessibility, demo labels and text honesty", () => {
  const html = readFileSync(path.join(ROOT, "webpage/index.html"), "utf8");
  const css = readFileSync(path.join(ROOT, "webpage/style.css"), "utf8");
  const js = readFileSync(path.join(ROOT, "webpage/script.js"), "utf8");
  const api = readFileSync(path.join(ROOT, "api/index.js"), "utf8");

  assert.ok(/\[hidden\]\s*\{[^}]*display:\s*none\s*!important/.test(css), "must have global [hidden] rule");
  assert.ok(/<main id="main-content">/.test(html) && /href="#main-content"/.test(html), "skip link must target main-content");
  const asideIdx = html.indexOf('class="app-sidebar"');
  const mainIdx = html.indexOf('<main id="main-content">');
  const mainEnd = html.indexOf("</main>");
  assert.ok(asideIdx > -1 && asideIdx < mainIdx, "sidebar must be outside and before main");
  assert.ok(!html.slice(mainIdx, mainEnd).includes("<aside"), "sidebar must not be inside main");
  assert.ok(/\.hero-visual \.float-toast\s*\{[\s\S]*?position:\s*relative/.test(css), "toast must sit in flow below player card");
  assert.ok(/body\[data-mode="light"\] \.dash-lv-pill/.test(css), "light mode level pill needs contrast fix");
  assert.ok(!/4\.9\s*·\s*312/.test(html), "fake review count must be removed");
  assert.ok(/ตัวอย่าง \(เดโม\)/.test(html) && /ตัวอย่างคอร์ส \(เดโม\)/.test(html), "landing cards must be marked demo");
  assert.ok(/href="#\/market">ไปที่มาร์เก็ตเพลส/.test(html), "landing product button must link to marketplace");
  assert.ok(/href="#\/community">ชุมชน/.test(html), "footer must include community link");
  assert.ok(!/>Extended</.test(html), "license label must be Thai + English");
  assert.ok(/Nova AI \(เดโม\)/.test(html) && /Nova AI \(เดโม\)/.test(js), "use Nova AI (เดโม) consistently");
  for (const bad of ["เควสรอย", "โลดเดียวดาย", "พремียม", "ระยะเวลา (duration_type)", "โดเมนความรู้ (dev_domain)", "body[data-theme]", "Option A", "verification_status</span>", "บทบาท (role)"]) {
    assert.ok(!js.includes(bad) && !html.includes(bad), "dev term/typo must be removed: " + bad);
  }
  assert.ok(/function replaceThaiPhrase/.test(js) && !/out\.split\(k\)\.join/.test(js), "i18n must not replace Thai substrings mid-word");
  assert.ok(/countMonthlyQualifiedQuests/.test(api) && /reviewer\.role = 'admin'/.test(api), "monthly XEN must count only admin-approved manual_review quests");
});

test("Phase 3: legal pages, guardian details, evidence upload, admin tables and OG image", () => {
  const html = readFileSync(path.join(ROOT, "webpage/index.html"), "utf8");
  const js = readFileSync(path.join(ROOT, "webpage/script.js"), "utf8");
  const api = readFileSync(path.join(ROOT, "api/index.js"), "utf8");
  const css = readFileSync(path.join(ROOT, "webpage/style.css"), "utf8");

  for (const route of ["terms", "privacy", "contact"]) {
    assert.ok(new RegExp('ROUTES\\.' + route + '\\s*=').test(js), "missing legal route " + route);
    assert.ok(html.includes('href="#/' + route + '"'), "footer must link to " + route);
  }
  assert.ok(js.includes("[อีเมลทีม]"), "contact page must show team email placeholder");
  assert.ok(/guardian_name TEXT/.test(api) && /guardian_email TEXT/.test(api) && /guardian_status TEXT/.test(api), "guardian columns missing");
  assert.ok(api.includes('/api/me/guardian'), "missing guardian update endpoint");
  assert.ok(js.includes('id="guardianFields"') && js.includes('id="guardianForm"'), "guardian forms missing");
  assert.ok(/data-guardian-no/.test(js) && /guardian\.rejected/.test(api), "guardian reject action missing");
  assert.ok(/rawNote\.length < 3/.test(api) && /function reasonDialog/.test(js), "rejection reason must be required in API and UI");
  assert.ok(/evidence_image TEXT/.test(api) && /1000000/.test(api) && /evidence_image = ''/.test(api), "evidence image limits and cleanup missing");
  assert.ok(/function resizeEvidenceImage/.test(js) && /function evidenceImgHtml/.test(js), "frontend evidence resize missing");
  assert.ok(/function adminPaging/.test(api) && /function sendAdminList/.test(api), "admin pagination helpers missing");
  assert.ok(/function adminToolbarHtml/.test(js) && /function adminPagerHtml/.test(js) && /function auditMetaHtml/.test(js), "admin controls missing");
  assert.ok(!/JSON\.stringify\(l\.metadata\)/.test(js), "audit logs must not show raw JSON");
  assert.ok(/adminState\.page/.test(js) && /data-admin-page/.test(js), "admin pagination UI missing");
  assert.ok(/statusAllowed.*pending/.test(api), "admin product queue must default to pending");
  assert.ok(/data-jump-tab/.test(js) && /admin-more-stats/.test(css), "admin queue stats layout missing");
  assert.ok(/createOpen:\s*false/.test(js) && /cs\.createOpen = false/.test(js), "post form must collapse after publishing");
  assert.ok(/property="og:image"/.test(html) && /property="og:image:width" content="1200"/.test(html) && /property="og:image:height" content="630"/.test(html), "OG meta missing");
  const png = readFileSync(path.join(ROOT, "webpage/og-image.png"));
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], "og-image.png must be PNG");
  assert.equal(png.readUInt32BE(16), 1200, "OG width must be 1200");
  assert.equal(png.readUInt32BE(20), 630, "OG height must be 630");
});

test("Phase 4: Anuphan files, brand palette, glass limits, touch targets, 360px and motion budget", () => {
  const html = readFileSync(path.join(ROOT, "webpage/index.html"), "utf8");
  const css = readFileSync(path.join(ROOT, "webpage/style.css"), "utf8");
  const js = readFileSync(path.join(ROOT, "webpage/script.js"), "utf8");
  const api = readFileSync(path.join(ROOT, "api/index.js"), "utf8");
  const readme = readFileSync(path.join(ROOT, "README.md"), "utf8");

  for (const font of ["Anuphan-VariableFont_wght.woff2", "Anuphan-Latin-VariableFont_wght.woff2"]) {
    const buf = readFileSync(path.join(ROOT, "webpage/fonts", font));
    assert.equal(buf.subarray(0, 4).toString("ascii"), "wOF2", font + " must be WOFF2");
    assert.ok(buf.length > 10000, font + " must not be empty placeholder");
  }
  assert.ok(/unicode-range/.test(css) && /fonts\/Anuphan-VariableFont_wght\.woff2/.test(css));
  assert.ok(/rel="preload" href="fonts\/Anuphan-VariableFont_wght\.woff2"/.test(html));

  assert.ok(/#2563eb/.test(css) && /#0d9488/.test(css), "brand palette colors missing");
  for (const legacy of ["#7c3aed", "#a855f7", "#4f46e5", "#0e7490", "#22d3ee", "#67e8f9", "#d8b4fe", "#e9d5ff", "#c4b5fd", "#3b5bdb", "#8fa9ff"]) {
    assert.ok(!css.toLowerCase().includes(legacy), "legacy purple/cyan color must be removed: " + legacy);
  }
  assert.ok(!/grad-text/.test(html) && !/grad-text/.test(js), "gradient text usages must be removed");
  assert.ok(!/4 มิติ/.test(html + js + readme), "avoid repeated 4-dimension phrase");
  assert.ok(!/<span>เลเวลรวม<\/span>/.test(html) && !/มิติสกิล<\/(span|b)>/.test(html) && !/>31</.test(html), "player card duplicate level/31 stat must be fixed");
  assert.ok(!/\p{Extended_Pictographic}/u.test(html + js + api), "emoji must be replaced with SVG icons/text");

  assert.ok(/\.btn-ghost,\s*\n?\.player-card, \.product-card, \.card[\s\S]{0,260}backdrop-filter: none !important/.test(css), "glass must be limited to nav/tabs/popup/toast");
  assert.ok(!/\.toast, \.fx-levelup, \.fx-skill/.test(css), "fx popups must not use glass");

  for (const [re, label] of [
    [/\.app-sidebar a\[data-side\]\s*\{[^}]*min-height:\s*44px/, "sidebar touch target"],
    [/\.section-tabs a\s*\{[^}]*min-height:\s*44px/, "section tabs touch target"],
    [/\.tab-bar \.tab\s*\{[^}]*min-height:\s*44px/, "admin tabs touch target"],
  ]) assert.ok(re.test(css), label + " must be at least 44px");
  assert.ok(/@media \(max-width: 360px\)/.test(css), "360px breakpoint missing");
  assert.ok(/<a href="#\/quests" data-tab-group="home"/.test(html), "bottom home tab must go to quests");

  assert.ok(!/\binfinite\b/.test(css), "infinite animation not allowed");
  for (const [idx, line] of css.split("\n").entries()) {
    if (!/(animation|transition):/.test(line) || /:\s*none\b/.test(line)) continue;
    for (const m of line.matchAll(/(-?\d*\.?\d+)(ms|s)\b/g)) {
      const ms = parseFloat(m[1]) * (m[2] === "s" ? 1000 : 1);
      assert.ok(Math.abs(ms) <= 400 || Math.abs(ms) < 1, `animation/transition over 400ms at style.css:${idx + 1}: ${line.trim()}`);
    }
  }
});
