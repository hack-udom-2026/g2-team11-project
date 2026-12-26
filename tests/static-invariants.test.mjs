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
