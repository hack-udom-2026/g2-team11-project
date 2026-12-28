// Phase 1 security regression tests: cookie sessions, CSRF, admin guards, password hashing/migration, XEN atomics
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { bootWorker } from "./helpers/worker.mjs";

const RUN = Date.now().toString(36);
const ADMIN_PASSWORD = "test-admin-" + crypto.randomUUID();
const USER_PASSWORD = "test-pass-" + RUN + "-1";

async function legacyPasswordHash(password, salt) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: enc.encode(salt), iterations: 10000, hash: "SHA-256" },
    key,
    256
  );
  const hex = [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${salt}:${hex}`;
}

test("security — cookie session / CSRF / admin 403 / password rules / legacy rehash / XEN atomic", async (t) => {
  const worker = await bootWorker({ bindings: { ADMIN_PASSWORD } });
  const { api } = worker;
  t.after(() => worker.dispose());

  await api("/health");

  let adminCookie = null;

  await t.test("ล็อกอินคืนคุกกี้ HttpOnly SameSite=Lax และไม่ส่ง token ใน JSON", async () => {
    const res = await worker.mf.dispatchFetch("http://localhost/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost" },
      body: JSON.stringify({ username: "admin", password: ADMIN_PASSWORD }),
    });
    assert.equal(res.status, 200);
    const setCookie = res.headers.get("set-cookie") || "";
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=Lax/i);
    const data = await res.json();
    assert.equal("token" in data, false, "must not return session token in JSON");
    adminCookie = (setCookie.match(/session_token=[^;]+/) || [null])[0];
    assert.ok(adminCookie && adminCookie.length > 10);
  });

  await t.test("CSRF: POST ที่มาจาก Origin อื่นถูกปฏิเสธ 403", async () => {
    const bad = await api("/auth/logout", { method: "POST", cookie: adminCookie, origin: "http://evil.example" });
    assert.equal(bad.status, 403);
    const still = await api("/auth/session", { cookie: adminCookie });
    assert.equal(still.status, 200);
    assert.equal(still.data.authenticated, true);
  });

  await t.test("บัญชีธรรมดาเรียก API แอดมินทุกตัวได้ 403", async () => {
    const reg = await api("/auth/register", {
      method: "POST",
      body: { username: "regular_" + RUN, password: USER_PASSWORD },
    });
    assert.equal(reg.status, 201);
    const cookie = reg.sessionCookie;
    const gets = [
      "/admin/stats", "/admin/attempts", "/admin/users", "/admin/posts?status=pending",
      "/admin/comments?status=pending", "/admin/guardian-pending", "/admin/audit-logs",
      "/admin/products",
    ];
    for (const p of gets) {
      const r = await api(p, { cookie });
      assert.equal(r.status, 403, "GET " + p);
    }
    const posts = [
      ["/admin/users/1/grant", { amount: 10, reason: "x" }],
      ["/admin/users/1/role", { role: "user" }],
      ["/admin/posts/1/moderate", { approve: true }],
      ["/admin/comments/1/moderate", { approve: true }],
      ["/admin/users/2/guardian-consent", { approve: true }],
      ["/admin/products/1/moderate", { approve: true }],
      ["/admin/products/1/remove", {}],
    ];
    for (const [p, body] of posts) {
      const r = await api(p, { method: "POST", cookie, body });
      assert.equal(r.status, 403, "POST " + p);
    }
  });

  await t.test("รหัสผ่านใหม่ต้องอย่างน้อย 8 ตัว ทั้งสมัครและเปลี่ยนรหัส", async () => {
    const shortReg = await api("/auth/register", {
      method: "POST",
      body: { username: "short_" + RUN, password: "1234567" },
    });
    assert.equal(shortReg.status, 400);
    const okReg = await api("/auth/register", {
      method: "POST",
      body: { username: "ok_" + RUN, password: "12345678" },
    });
    assert.equal(okReg.status, 201);
    const cookie = okReg.sessionCookie;
    const shortChange = await api("/me/password", {
      method: "POST", cookie, body: { old_password: "12345678", new_password: "1234567" },
    });
    assert.equal(shortChange.status, 400);
    const okChange = await api("/me/password", {
      method: "POST", cookie, body: { old_password: "12345678", new_password: "abcdefgh" },
    });
    assert.equal(okChange.status, 200);
  });

  await t.test("บัญชีรหัสผ่าน hash รูปแบบเก่า (salt:hash 10,000 รอบ) ยังล็อกอินได้และถูกแฮชใหม่", async () => {
    const db = await worker.mf.getD1Database("DB");
    const legacyUsername = "legacy_" + RUN;
    const legacyPassword = "legacy-pass-" + RUN;
    const legacyHash = await legacyPasswordHash(legacyPassword, "legacy_salt_" + RUN);
    await db.prepare("INSERT INTO users (username, password_hash, display_name) VALUES (?, ?, ?)")
      .bind(legacyUsername, legacyHash, legacyUsername).run();
    const login = await api("/auth/login", { method: "POST", body: { username: legacyUsername, password: legacyPassword } });
    assert.equal(login.status, 200);
    assert.ok(login.sessionCookie);
    const row = await db.prepare("SELECT password_hash FROM users WHERE username = ?").bind(legacyUsername).first();
    assert.match(row.password_hash, /^pbkdf2_sha256\$/);
    const relogin = await api("/auth/login", { method: "POST", body: { username: legacyUsername, password: legacyPassword } });
    assert.equal(relogin.status, 200);
  });

  await t.test("โอน XEN เกินวงเงินต่อวันถูกบล็อกแบบ atomic และยอดคงเหลือตรง ledger", async () => {
    const natLogin = await api("/auth/login", { method: "POST", body: { username: "nat", password: "1234" } });
    assert.equal(natLogin.status, 200);
    const natCookie = natLogin.sessionCookie;
    const grant = await api("/admin/users/2/grant", {
      method: "POST", cookie: adminCookie, body: { amount: 3000, reason: "test daily limit" },
    });
    assert.equal(grant.status, 200);
    for (let i = 0; i < 2; i++) {
      const r = await api("/xen/transfer", {
        method: "POST", cookie: natCookie, body: { to_username: "admin", amount: 1000 },
      });
      assert.equal(r.status, 201, "transfer " + (i + 1));
    }
    const over = await api("/xen/transfer", {
      method: "POST", cookie: natCookie, body: { to_username: "admin", amount: 1 },
    });
    assert.equal(over.status, 400);
    const wallet = await api("/wallet", { cookie: natCookie });
    assert.equal(wallet.data.balance, 1200 + 3000 - 2000);
    const sum = await (await worker.mf.getD1Database("DB"))
      .prepare("SELECT COALESCE(SUM(amount), 0) total FROM xen_ledger_entries WHERE user_id = 2")
      .first();
    assert.equal(sum.total, wallet.data.balance);
  });

  await t.test("frontend มี confirmDialog ก่อนมอบ XEN/เปลี่ยนสิทธิ์/ถอดสินค้า/โอน", () => {
    const src = readFileSync(path.resolve(import.meta.dirname, "../webpage/script.js"), "utf8");
    assert.ok(/function confirmDialog/.test(src));
    for (const needle of ["ยืนยันการโอน XEN", "ยืนยันการมอบ XEN", "ยืนยันการเปลี่ยนสิทธิ์", "ยืนยันการถอดสินค้า"]) {
      assert.ok(src.includes(needle), "missing confirm for " + needle);
    }
  });
});

test("security — fresh seed does not accept old admin123 password", async (t) => {
  const worker = await bootWorker();
  t.after(() => worker.dispose());
  const { api } = worker;
  const health = await api("/health");
  assert.equal(health.status, 200);
  const old = await api("/auth/login", { method: "POST", body: { username: "admin", password: "admin123" } });
  assert.equal(old.status, 401);
});
