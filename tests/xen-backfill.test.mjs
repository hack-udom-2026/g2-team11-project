// Regression tests: reconcile XEN wallets to ledger (positive/negative differences), idempotent, loud on errors
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { bootWorker } from "./helpers/worker.mjs";

const ADMIN_PASSWORD = "test-admin-" + crypto.randomUUID();

async function ledgerSummary(db, uid) {
  const row = await db.prepare(
    "SELECT COALESCE(SUM(amount), 0) total, COUNT(*) c FROM xen_ledger_entries WHERE user_id = ?"
  ).bind(uid).first();
  return { total: row.total, count: row.c };
}

test("xen backfill — เติมส่วนต่าง balance - SUM(amount) ทั้งบวก/ลบ, ไม่ทับยอดเดิม, รันซ้ำไม่เพิ่ม, โอนต่อได้ถูกต้อง", async (t) => {
  const persistDir = path.join(import.meta.dirname, ".tmp", "persist-" + crypto.randomUUID());
  mkdirSync(persistDir, { recursive: true });
  t.after(() => rmSync(persistDir, { recursive: true, force: true }));
  const boot = () => bootWorker({ bindings: { ADMIN_PASSWORD }, persistenceDir: persistDir });

  const w1 = await boot();
  assert.equal((await w1.api("/health")).status, 200);
  const db1 = await w1.mf.getD1Database("DB");
  const run = `${Date.now().toString(36)}${Math.floor(Math.random() * 100000)}`;
  const addUser = async (name, coins) => {
    const r = await db1.prepare(
      "INSERT INTO users (username, password_hash, display_name, coins) VALUES (?, ?, ?, ?)"
    ).bind((name + "_" + run).slice(0, 20), "x:y", name, coins).run();
    return r.meta.last_row_id;
  };

  // ไม่มี ledger เลย / coins เดิมไม่มี wallet / wallet มียอดต่างจาก coins
  const orphanId = await addUser("orphan", 0);
  await db1.prepare("INSERT INTO xen_wallets (user_id, balance, updated_at) VALUES (?, ?, datetime('now'))")
    .bind(orphanId, 777).run();
  const legacyId = await addUser("legacy", 500);
  const walletId = await addUser("wallet", 999);
  await db1.prepare("INSERT INTO xen_wallets (user_id, balance, updated_at) VALUES (?, ?, datetime('now'))")
    .bind(walletId, 300).run();

  // ผู้ใช้จริงสำหรับทดสอบโอน: กระเป๋า 100 แต่ประวัติรวม 30 → ต้องเติม +70
  const username = ("recon_" + run).slice(0, 20);
  const reg = await w1.api("/auth/register", {
    method: "POST",
    body: { username, password: "test-pass-" + run + "-1" },
  });
  assert.equal(reg.status, 201, JSON.stringify(reg.data));
  const positiveId = reg.data.user.id;
  const positiveCookie = reg.sessionCookie;
  await db1.prepare("UPDATE users SET birthdate = '2004-01-01' WHERE id = ?").bind(positiveId).run();
  await db1.prepare("UPDATE user_identities SET verification_status = 'verified' WHERE user_id = ?").bind(positiveId).run();
  await db1.prepare("UPDATE xen_wallets SET balance = 100 WHERE user_id = ?").bind(positiveId).run();
  await db1.prepare(
    `INSERT INTO xen_ledger_entries (user_id, amount, allowed_source, source_ref, idempotency_key, note)
     VALUES (?, 30, 'admin_grant', 'test', ?, 'ประวัติเดิม 30')`
  ).bind(positiveId, `xen:test:history:${positiveId}`).run();

  // ยอดติดลบฝั่ง ledger: กระเป๋า 50 แต่ประวัติรวม 80 → ต้องเติม -30
  const negativeId = await addUser("negative", 0);
  await db1.prepare("INSERT INTO xen_wallets (user_id, balance, updated_at) VALUES (?, ?, datetime('now'))")
    .bind(negativeId, 50).run();
  await db1.prepare(
    `INSERT INTO xen_ledger_entries (user_id, amount, allowed_source, source_ref, idempotency_key, note)
     VALUES (?, 80, 'admin_grant', 'test', ?, 'ประวัติเดิม 80')`
  ).bind(negativeId, `xen:test:history:${negativeId}`).run();

  assert.deepEqual(await ledgerSummary(db1, positiveId), { total: 30, count: 1 });
  assert.deepEqual(await ledgerSummary(db1, negativeId), { total: 80, count: 1 });
  await w1.dispose();

  // บูตครั้งที่ 2: backfill เติมส่วนต่างโดยไม่เขียนทับยอดในกระเป๋า
  const w2 = await boot();
  assert.equal((await w2.api("/health")).status, 200);
  const db2 = await w2.mf.getD1Database("DB");
  const balances2 = await db2.prepare(
    "SELECT user_id, balance FROM xen_wallets WHERE user_id IN (?, ?, ?, ?, ?) ORDER BY user_id"
  ).bind(orphanId, legacyId, walletId, positiveId, negativeId).all();
  assert.deepEqual(
    Object.fromEntries(balances2.results.map((r) => [r.user_id, r.balance])),
    { [orphanId]: 777, [legacyId]: 500, [walletId]: 300, [positiveId]: 100, [negativeId]: 50 },
    "ยอดเดิมในกระเป๋าต้องไม่ถูกเขียนทับ"
  );

  const expectedOpening = [[orphanId, 777], [legacyId, 500], [walletId, 300]];
  for (const [uid, amount] of expectedOpening) {
    const entries = await db2.prepare(
      "SELECT amount, allowed_source, idempotency_key FROM xen_ledger_entries WHERE user_id = ?"
    ).bind(uid).all();
    assert.equal(entries.results.length, 1);
    assert.equal(entries.results[0].amount, amount);
    assert.equal(entries.results[0].allowed_source, "migration_opening");
    assert.equal(entries.results[0].idempotency_key, `xen:reconcile:wallet:user:${uid}`);
  }

  const positiveEntries = await db2.prepare(
    "SELECT amount, allowed_source, source_ref, idempotency_key FROM xen_ledger_entries WHERE user_id = ? ORDER BY amount"
  ).bind(positiveId).all();
  assert.deepEqual(positiveEntries.results.map((r) => r.amount), [30, 70]);
  const positiveAdjust = positiveEntries.results.find((r) => r.amount === 70);
  assert.equal(positiveAdjust.allowed_source, "migration_opening");
  assert.equal(positiveAdjust.source_ref, "wallet_reconcile");
  assert.equal(positiveAdjust.idempotency_key, `xen:reconcile:wallet:user:${positiveId}`);
  assert.deepEqual(await ledgerSummary(db2, positiveId), { total: 100, count: 2 });

  const negativeEntries = await db2.prepare(
    "SELECT amount, allowed_source, source_ref, idempotency_key FROM xen_ledger_entries WHERE user_id = ? ORDER BY amount"
  ).bind(negativeId).all();
  assert.deepEqual(negativeEntries.results.map((r) => r.amount), [-30, 80]);
  const negativeAdjust = negativeEntries.results.find((r) => r.amount === -30);
  assert.equal(negativeAdjust.allowed_source, "migration_opening");
  assert.equal(negativeAdjust.source_ref, "wallet_reconcile");
  assert.equal(negativeAdjust.idempotency_key, `xen:reconcile:wallet:user:${negativeId}`);
  assert.deepEqual(await ledgerSummary(db2, negativeId), { total: 50, count: 2 });

  // หลัง backfill แล้วโอนออก 10: ยอดต้องเหลือ 90 และ ledger ต้องตรง
  const transfer = await w2.api("/xen/transfer", {
    method: "POST",
    cookie: positiveCookie,
    body: { to_username: "admin", amount: 10, idempotency_key: "recon-transfer-" + run },
  });
  assert.equal(transfer.status, 201, JSON.stringify(transfer.data));
  assert.equal(transfer.data.balance, 90);
  const positiveBalanceAfter = await db2.prepare("SELECT balance FROM xen_wallets WHERE user_id = ?")
    .bind(positiveId).first();
  assert.equal(positiveBalanceAfter.balance, 90);
  assert.deepEqual(await ledgerSummary(db2, positiveId), { total: 90, count: 3 });
  await w2.dispose();

  // บูตครั้งที่ 3: รัน backfill ซ้ำต้องไม่เพิ่มรายการหรือยอดอีก
  const w3 = await boot();
  assert.equal((await w3.api("/health")).status, 200);
  const db3 = await w3.mf.getD1Database("DB");
  assert.deepEqual(await ledgerSummary(db3, positiveId), { total: 90, count: 3 });
  assert.deepEqual(await ledgerSummary(db3, negativeId), { total: 50, count: 2 });
  for (const [uid, amount] of expectedOpening) {
    assert.deepEqual(await ledgerSummary(db3, uid), { total: amount, count: 1 });
  }
  const reconcileRows = await db3.prepare(
    "SELECT COUNT(*) c FROM xen_ledger_entries WHERE idempotency_key LIKE 'xen:reconcile:wallet:user:%' AND user_id IN (?, ?, ?, ?, ?)"
  ).bind(orphanId, legacyId, walletId, positiveId, negativeId).first();
  assert.equal(reconcileRows.c, 5, "ห้ามมียอด reconcile ซ้ำเมื่อรัน backfill ซ้ำ");
  await w3.dispose();
});

test("xen backfill — แถวที่เติมไม่ได้ต้องแจ้ง error ไม่ข้ามเงียบ ๆ", async (t) => {
  const persistDir = path.join(import.meta.dirname, ".tmp", "persist-" + crypto.randomUUID());
  mkdirSync(persistDir, { recursive: true });
  t.after(() => rmSync(persistDir, { recursive: true, force: true }));
  const boot = () => bootWorker({ bindings: { ADMIN_PASSWORD }, persistenceDir: persistDir });

  const w1 = await boot();
  assert.equal((await w1.api("/health")).status, 200);
  const db1 = await w1.mf.getD1Database("DB");
  const run = `${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
  const user = await db1.prepare(
    "INSERT INTO users (username, password_hash, display_name) VALUES (?, ?, ?)"
  ).bind("block_" + run, "x:y", "block").run();
  const uid = user.meta.last_row_id;
  await db1.prepare("INSERT INTO xen_wallets (user_id, balance, updated_at) VALUES (?, 123, datetime('now'))")
    .bind(uid).run();
  await db1.prepare(
    `CREATE TRIGGER test_block_reconcile BEFORE INSERT ON xen_ledger_entries
     WHEN NEW.allowed_source = 'migration_opening'
     BEGIN SELECT RAISE(ABORT, 'TEST_RECONCILE_BLOCKED'); END`
  ).run();
  await w1.dispose();

  const w2 = await boot();
  const health = await w2.api("/health");
  assert.equal(health.status, 500, "ถ้าเติม ledger ไม่ได้ ต้องล้มเหลวและส่ง error ไม่ใช่ข้ามเงียบ");
  const db2 = await w2.mf.getD1Database("DB");
  assert.deepEqual(await ledgerSummary(db2, uid), { total: 0, count: 0 });
  await w2.dispose();
});
