// Tests for the admin password reset SQL generator (must work with currently deployed legacy hash format)
import test from "node:test";
import assert from "node:assert/strict";
import { pbkdf2Sync } from "node:crypto";
import { buildAdminPasswordSql, LEGACY_ITERATIONS } from "../scripts/set-admin-password.mjs";

test("admin password script — สร้าง SQL hash แบบเก่า salt:hash 10,000 รอบ ที่โค้ด deploy ปัจจุบันตรวจได้", () => {
  assert.throws(() => buildAdminPasswordSql("1234567"), /อย่างน้อย 8/);
  const password = "new-admin-pass-" + crypto.randomUUID();
  const sql = buildAdminPasswordSql(password);
  assert.equal(sql.includes(password), false, "SQL ต้องไม่มีรหัสผ่านแบบข้อความธรรมดา");
  const match = sql.match(/password_hash = '([0-9a-f]+:[0-9a-f]+)'/);
  assert.ok(match, "ต้องมี password_hash รูปแบบ salt:hash");
  const [salt, hash] = match[1].split(":");
  assert.equal(salt.length, 32);
  assert.equal(hash.length, 64);
  const expected = pbkdf2Sync(password, salt, LEGACY_ITERATIONS, 32, "sha256").toString("hex");
  assert.equal(hash, expected, "hash ต้องตรงกับ PBKDF2-SHA256 10,000 รอบแบบที่โค้ดเดิมใช้");
  assert.match(sql, /UPDATE users SET password_hash = .* WHERE username = 'admin';/);
  assert.match(sql, /DELETE FROM sessions WHERE user_id = \(SELECT id FROM users WHERE username = 'admin'\);/);
});
