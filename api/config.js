// ============================================================
// Amanah up — ไฟล์ตั้งค่ากลาง (แก้สูตร/กติกาที่นี่ที่เดียว)
// Pure module: ห้าม import โมดูลอื่น เพื่อให้ `node --test` ทดสอบได้
// ============================================================

// ---------- สกุลเงินภายใน (ระบบเดียว) ----------
export const CURRENCY = Object.freeze({ code: "XEN", symbol: "◈" });

// ---------- ระบบความก้าวหน้า (EXP -> Level) ----------
export const PROGRESSION = Object.freeze({
  level_base_exp: 100, // EXP ที่ต้องใช้จากเลเวล 1 -> 2
  level_exp_step: 50, // แต่ละเลเวลถัดไปเพิ่มขึ้นอีกเท่านี้
  dimensions: Object.freeze(["overall_level", "skill", "achievement", "learning"]),
});

export function levelNeed(level) {
  const l = Math.max(1, Number(level) || 1);
  return PROGRESSION.level_base_exp + (l - 1) * PROGRESSION.level_exp_step;
}

// รับ EXP สะสมในเลเวลปัจจุบัน + เลเวล แล้วคำนวณขั้นถัดไป (ไม่มี side effect)
export function applyLevelGain(exp, level) {
  let e = Math.max(0, Math.floor(Number(exp) || 0));
  let l = Math.max(1, Math.floor(Number(level) || 1));
  let gained = 0;
  while (e >= levelNeed(l)) {
    e -= levelNeed(l);
    l += 1;
    gained += 1;
  }
  return { exp: e, level: l, gained };
}

// ---------- เควส ----------
export const QUEST_EXP = Object.freeze({ easy: 50, medium: 100, hard: 200 });
export const DIFFICULTIES = Object.freeze(["easy", "medium", "hard"]);

// เควสง่าย = self_check / เควสกลาง-ยาก = manual_review (ห้ามให้ AI ตัดสินเอง)
export const QUEST_VERIFY_METHODS = Object.freeze(["self_check", "manual_review"]);
export const QUEST_VERIFY_TABLE = Object.freeze({
  easy: "self_check",
  medium: "manual_review",
  hard: "manual_review",
});

export function verifyMethodFor(difficulty) {
  return QUEST_VERIFY_TABLE[difficulty] || "manual_review";
}

// แปลงค่าเก่า (self/evidence/ai) ให้เป็นค่าใหม่ กันบั๊กจากข้อมูลดิบเดิม
export function normalizeVerifyMethod(raw) {
  const v = String(raw || "");
  if (v === "self" || v === "self_check") return "self_check";
  return "manual_review"; // evidence / ai / อื่น ๆ
}

// ---------- เศรษฐกิจ XEN (แยกจาก EXP สมบูรณ์) ----------
// รายการ "แหล่งที่มา" ที่อนุญาตให้เขียน xen_ledger_entries ได้
// ห้ามมี quest_completion / quest_reward เด็ดขาด — เควสให้ EXP เท่านั้น
export const XEN_REJECTED_SOURCES = Object.freeze(["quest_completion", "quest_reward"]);
export const XEN_ALLOWED_SOURCES = Object.freeze([
  "admin_grant",
  "monthly_stipend",
  "anniversary_reward",
  "marketplace_purchase",
  "marketplace_sale",
  "p2p_transfer_in",
  "p2p_transfer_out",
  "migration_opening",
]);

export function isXenSourceAllowed(source) {
  const s = String(source || "");
  return XEN_ALLOWED_SOURCES.includes(s) && !XEN_REJECTED_SOURCES.includes(s);
}

export const XEN_LIMITS = Object.freeze({
  min_transfer: 1, // XEN ขั้นต่ำต่อครั้ง
  max_per_transfer: 1000, // XEN สูงสุดต่อครั้ง
  max_out_per_day: 2000, // XEN โอนออกรวมสูงสุดต่อวัน (anti-fraud)
});

export const XEN_MONTHLY = Object.freeze({
  base: 300,
  bonus_per_quest: 20,
  bonus_max: 200,
  min_quests: 3,
});

export const XEN_ANNIVERSARY = Object.freeze({ reward: 1000, days: 365 });

// ---------- โซนอายุ + การกำกับดูแลเนื้อหา ----------
export const AGE_ZONES = Object.freeze({
  UNDER_13: "under13",
  TEEN: "13_17",
  ADULT: "18_plus",
});

export function ageZoneFrom(age) {
  if (age === null || age === undefined || !Number.isFinite(Number(age))) return null;
  const a = Number(age);
  if (a < 0) return null;
  if (a < 13) return AGE_ZONES.UNDER_13;
  if (a < 18) return AGE_ZONES.TEEN;
  return AGE_ZONES.ADULT;
}

export const MODERATION = Object.freeze({
  child_age_limit: 13,
  minor_age_limit: 18,
  minor_post_requires_approval: true,
  minor_comment_requires_approval: true,
  product_requires_approval: true,
  guardian_consent_required_under: 13,
});

// ---------- idempotency key builders (กันให้ EXP/XEN ซ้ำ) ----------
export const KEYS = Object.freeze({
  questSubmission: (submissionId, dimension) => `quest_submission:${submissionId}:${dimension}`,
  reward: (rewardId, userId, dimension) => `reward:${rewardId}:user:${userId}:${dimension}`,
  monthly: (userId, ym) => `xen:monthly:${userId}:${ym}`,
  anniversary: (userId) => `xen:anniversary:${userId}`,
  adminGrant: (userId, nonce) => `xen:admin_grant:${userId}:${nonce}`,
  transfer: (transferId, side) => `xen:transfer:${transferId}:${side}`,
  purchase: (purchaseId, side) => `xen:purchase:${purchaseId}:${side}`,
  migrationOpening: (userId) => `xen:migrate:coins:user:${userId}`,
});
