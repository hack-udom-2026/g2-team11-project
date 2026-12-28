// Regression tests: opening XEN ledger entry for existing wallet balances without ledger entries
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { bootWorker } from "./helpers/worker.mjs";

const ADMIN_PASSWORD = "test-admin-" + crypto.randomUUID();

test("xen backfill — เติมยอดยกมาให้กระเป๋าที่ไม่มี ledger โดยไม่ทับยอดเดิม และรันซ้ำไม่บวกซ้ำ", async (t) => {
  const persistDir = path.join(import.meta.dirname, ".tmp", "persist-" + crypto.randomUUID());
  mkdirSync(persistDir, { recursive: true });
  t.after(() => rmSync(persistDir, { recursive: true, force: true }));

  const boot = () => bootWorker({ bindings: { ADMIN_PASSWORD }, persistenceDir: persistDir });

  // บูตครั้งแรก: seed ตามปกติ แล้วจำลองข้อมูลเดิมที่ยังไม่มีรายการ ledger
  const w1 = await boot();
  assert.equal((await w1.api("/health")).status, 200);
  const db1 = await w1.mf.getD1Database("DB");
  const run = `${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
  const addUser = async (name, coins) => {
    const r = await db1.prepare(
      "INSERT INTO users (username, password_hash, display_name, coins) VALUES (?, ?, ?, ?)"
    ).bind(name + "_" + run, "x:y", name, coins).run();
    return r.meta.last_row_id;
  };
  const orphanId = await addUser("orphan", 0);
  await db1.prepare("INSERT INTO xen_wallets (user_id, balance, updated_at) VALUES (?, ?, datetime('now'))")
    .bind(orphanId, 777).run();
  const legacyId = await addUser("legacy", 500);
  const walletId = await addUser("wallet", 999);
  await db1.prepare("INSERT INTO xen_wallets (user_id, balance, updated_at) VALUES (?, ?, datetime('now'))")
    .bind(walletId, 300).run();
  assert.equal((await db1.prepare("SELECT COUNT(*) c FROM xen_ledger_entries WHERE user_id IN (?, ?, ?)")
    .bind(orphanId, legacyId, walletId).first()).c, 0);
  await w1.dispose();

  // บูตครั้งที่ 2: backfill ต้องใส่ยอดยกมาจากยอดในกระเป๋าจริง โดยไม่เขียนทับยอดเดิม
  const w2 = await boot();
  assert.equal((await w2.api("/health")).status, 200);
  const db2 = await w2.mf.getD1Database("DB");
  const balances2 = await db2.prepare(
    "SELECT user_id, balance FROM xen_wallets WHERE user_id IN (?, ?, ?) ORDER BY user_id"
  ).bind(orphanId, legacyId, walletId).all();
  assert.deepEqual(
    Object.fromEntries(balances2.results.map((r) => [r.user_id, r.balance])),
    { [orphanId]: 777, [legacyId]: 500, [walletId]: 300 },
    "ยอดเดิมในกระเป๋าต้องไม่ถูกเขียนทับ"
  );
  const entries2 = await db2.prepare(
    "SELECT user_id, amount, allowed_source, idempotency_key FROM xen_ledger_entries WHERE user_id IN (?, ?, ?) ORDER BY user_id"
  ).bind(orphanId, legacyId, walletId).all();
  assert.equal(entries2.results.length, 3);
  for (const [uid, amount] of [[orphanId, 777], [legacyId, 500], [walletId, 300]]) {
    const row = entries2.results.find((r) => r.user_id === uid);
    assert.ok(row, "missing opening entry for user " + uid);
    assert.equal(row.amount, amount);
    assert.equal(row.allowed_source, "migration_opening");
    assert.equal(row.idempotency_key, `xen:migrate:coins:user:${uid}`);
  }
  await w2.dispose();

  // บูตครั้งที่ 3: รัน backfill ซ้ำต้องไม่เพิ่มรายการหรือยอดอีก
  const w3 = await boot();
  assert.equal((await w3.api("/health")).status, 200);
  const db3 = await w3.mf.getD1Database("DB");
  const entries3 = await db3.prepare(
    "SELECT user_id, amount FROM xen_ledger_entries WHERE user_id IN (?, ?, ?) ORDER BY user_id"
  ).bind(orphanId, legacyId, walletId).all();
  assert.equal(entries3.results.length, 3, "ห้ามมียอดยกมาซ้ำเมื่อรัน backfill ซ้ำ");
  const sums = await db3.prepare(
    "SELECT user_id, SUM(amount) total FROM xen_ledger_entries WHERE user_id IN (?, ?, ?) GROUP BY user_id ORDER BY user_id"
  ).bind(orphanId, legacyId, walletId).all();
  assert.deepEqual(
    Object.fromEntries(sums.results.map((r) => [r.user_id, r.total])),
    { [orphanId]: 777, [legacyId]: 500, [walletId]: 300 }
  );
  await w3.dispose();
});
