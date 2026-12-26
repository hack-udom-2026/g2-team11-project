// Unit test ของไฟล์ config กลาง (สูตร EXP/เลเวล, กติกาเควส, ไวท์ลิสต์ XEN)
import test from "node:test";
import assert from "node:assert/strict";
import {
  levelNeed,
  applyLevelGain,
  verifyMethodFor,
  normalizeVerifyMethod,
  isXenSourceAllowed,
  XEN_ALLOWED_SOURCES,
  XEN_REJECTED_SOURCES,
  KEYS,
  PROGRESSION,
  CURRENCY,
} from "../api/config.js";

test("สกุลเงินภายในมีชื่อเดียวคือ XEN", () => {
  assert.equal(CURRENCY.code, "XEN");
});

test("สูตร EXP -> Level ถูกต้อง ไต่ระดับได้ไม่วนลูป", () => {
  assert.equal(levelNeed(1), 100);
  assert.equal(levelNeed(2), 150);
  assert.equal(levelNeed(8), 450);
  const r = applyLevelGain(250, 1);
  assert.equal(r.level, 3);
  assert.equal(r.exp, 0);
  assert.equal(r.gained, 2);
  assert.deepEqual(applyLevelGain(50, 5), { exp: 50, level: 5, gained: 0 });
  assert.deepEqual(applyLevelGain(0, 1), { exp: 0, level: 1, gained: 0 });
});

test("เควสง่าย = self_check / เควสกลางและยาก = manual_review (ไม่มี AI ตัดสินเอง)", () => {
  assert.equal(verifyMethodFor("easy"), "self_check");
  assert.equal(verifyMethodFor("medium"), "manual_review");
  assert.equal(verifyMethodFor("hard"), "manual_review");
  assert.equal(normalizeVerifyMethod("self"), "self_check");
  assert.equal(normalizeVerifyMethod("evidence"), "manual_review");
  assert.equal(normalizeVerifyMethod("ai"), "manual_review");
});

test("เควสห้ามให้ XEN — whitelist ปฏิเสธ quest_completion / quest_reward เสมอ", () => {
  assert.equal(isXenSourceAllowed("quest_completion"), false);
  assert.equal(isXenSourceAllowed("quest_reward"), false);
  assert.equal(isXenSourceAllowed(""), false);
  assert.equal(isXenSourceAllowed(null), false);
  for (const s of XEN_ALLOWED_SOURCES) {
    assert.ok(!/quest/i.test(s), `แหล่ง XEN ห้ามเกี่ยวข้องกับเควส: ${s}`);
    assert.equal(isXenSourceAllowed(s), true, `แหล่งที่อนุญาตต้องผ่าน: ${s}`);
  }
  assert.ok(XEN_REJECTED_SOURCES.includes("quest_completion"));
  assert.ok(XEN_REJECTED_SOURCES.includes("quest_reward"));
});

test("idempotency key แยกกันตามมิติ ไม่มีทางชนกัน", () => {
  assert.notEqual(KEYS.questSubmission(1, "overall"), KEYS.questSubmission(1, "skill"));
  assert.notEqual(KEYS.questSubmission(1, "overall"), KEYS.questSubmission(2, "overall"));
  assert.notEqual(KEYS.reward(1, 2, "overall"), KEYS.reward(1, 2, "achievement"));
  assert.equal(KEYS.monthly(2, "2026-12"), "xen:monthly:2:2026-12");
});

test("มิติความก้าวหน้าครบ 4 แบบตาม Option A", () => {
  assert.deepEqual([...PROGRESSION.dimensions], ["overall_level", "skill", "achievement", "learning"]);
});
