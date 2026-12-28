// Integration test — รัน Worker จริงใน miniflare (D1 ในหน่วยความจำ) แล้วตรวจ invariant สำคัญทั้งหมด
import test from "node:test";
import assert from "node:assert/strict";
import { bootWorker } from "./helpers/worker.mjs";

const RUN = Date.now().toString(36);
const TEST_PASSWORD = "test-pass-" + RUN + "-1";
const ADMIN_PASSWORD = "test-admin-" + crypto.randomUUID();

test("Amanah up — invariant หลักของระบบ (XEN / EXP / ตัวตน / เควส / audit)", async (t) => {
  const worker = await bootWorker({ bindings: { ADMIN_PASSWORD } });
  const { api } = worker;
  t.after(() => worker.dispose());

  const A = { username: "tester_a_" + RUN, password: TEST_PASSWORD };
  const B = { username: "tester_b_" + RUN, password: TEST_PASSWORD };
  let cookieA = null, cookieB = null, cookieAdmin = null, cookieNat = null;

  await t.test("บูต Worker + สร้างตาราง + seed สำเร็จ", async () => {
    const r = await api("/health");
    assert.equal(r.status, 200);
    assert.equal(r.data.ok, true);
  });

  await t.test("สมัครใหม่: ได้ profiles/identities/wallet ครบ และ payload ไม่มีข้อมูลส่วนตัว", async () => {
    const r = await api("/auth/register", { method: "POST", body: A });
    assert.equal(r.status, 201);
    cookieA = r.sessionCookie;
    const u = r.data.user;
    assert.equal(u.xen, 0);
    assert.equal(u.verified, false);
    for (const key of ["password_hash", "birthdate", "identity_ref", "email", "verification_status"]) {
      assert.ok(!(key in u), `user payload ห้ามมีฟิลด์ส่วนตัว ${key}`);
    }
    const rb = await api("/auth/register", { method: "POST", body: B });
    cookieB = rb.sessionCookie;
    assert.equal(rb.status, 201);
  });

  await t.test("โปรไฟล์สาธารณะ (/profiles/:username) ไม่เปิดเผยข้อมูลส่วนตัว", async () => {
    const r = await api("/profiles/" + A.username, { cookie: cookieA });
    assert.equal(r.status, 200);
    const raw = JSON.stringify(r.data);
    for (const secret of ["identity_ref", "password_hash", "birthdate", "email", "verification_status", "xen"]) {
      assert.ok(!raw.includes(secret), `public profile ต้องไม่มี ${secret}`);
    }
    assert.equal(r.data.verified, false);
  });

  await t.test("ยืนยันตัวตน (simulated KYC) แล้วได้ยศ+เบดจ์ verified", async () => {
    const ob = await api("/me/onboarding", {
      method: "POST", cookie: cookieA,
      body: { display_name: "เทสเตอร์ A", birthdate: "2005-06-15", interests: ["technology"] },
    });
    assert.equal(ob.status, 200);
    const v = await api("/me/identity/verify", { method: "POST", cookie: cookieA, body: { identity_ref: "REF-TEST-0001" } });
    assert.equal(v.status, 200);
    const me = await api("/me", { cookie: cookieA });
    assert.equal(me.data.user.verified, true);
    const rewards = await api("/rewards", { cookie: cookieA });
    assert.equal(rewards.status, 200);
    const title = rewards.data.rewards.find((x) => x.code === "title_verified");
    assert.ok(title && title.earned_at, "ยืนยันตัวตนแล้วต้องได้ยศ title_verified");
  });

  let easySubmissionId = null;

  await t.test("เควสง่าย (self_check): ได้ EXP ครั้งเดียวพอดี และไม่ได้ XEN แม้แต่หน่วยเดียว", async () => {
    const before = await api("/me", { cookie: cookieA });
    const xenBefore = before.data.user.xen;
    const join = await api("/quests/1/join", { method: "POST", cookie: cookieA });
    assert.equal(join.status, 201);
    const sub = await api("/quests/1/submit", {
      method: "POST", cookie: cookieA,
      body: { evidence: "อ่านหนังสือ 30 นาที จบ 2 บท จดสรุปสั้น ๆ แล้ว" },
    });
    assert.equal(sub.status, 200);
    assert.equal(sub.data.submission.status, "approved");
    assert.equal(sub.data.exp_gained, 50);
    easySubmissionId = sub.data.submission.id;
    const after = await api("/me", { cookie: cookieA });
    // EXP รวม 100 = 50 (เควส) + 50 (รางวัล first_quest) → อัปเลเวล 2 พอดี (EXP ที่เก็บคือ "ยอดในเลเวลปัจจุบัน")
    assert.ok(sub.data.exp_result && sub.data.exp_result.overall.duplicate === false, "รายการ EXP แรกต้องไม่ duplicate");
    assert.equal(after.data.user.level, 2);
    assert.equal(after.data.user.exp, 0);
    assert.equal(after.data.user.xen, xenBefore, "ผ่านเควสต้องไม่ได้ XEN");
    assert.equal(after.data.dimensions.overall_level.level, 2, "มิติ overall ต้องเป็นเลเวล 2 เหมือนเลเวลหลัก");
  });

  await t.test("idempotency: รับเควสซ้ำ/อนุมัติซ้ำ ไม่มีทางได้ EXP สองเท่า", async () => {
    const admin = await api("/auth/login", { method: "POST", body: { username: "admin", password: ADMIN_PASSWORD } });
    cookieAdmin = admin.sessionCookie;
    const joinAgain = await api("/quests/1/join", { method: "POST", cookie: cookieA });
    assert.equal(joinAgain.status, 409);
    const before = await api("/me", { cookie: cookieA });
    const dec = await api("/quest-submissions/" + easySubmissionId + "/decision", {
      method: "POST", cookie: cookieAdmin, body: { approve: true, note: "พยายามอนุมัติซ้ำ" },
    });
    assert.equal(dec.status, 409, "รายการที่ตัดสินแล้วต้อง 409");
    const after = await api("/me", { cookie: cookieA });
    assert.equal(after.data.user.exp, before.data.user.exp, "EXP ห้ามเพิ่มซ้ำ");
    assert.equal(after.data.user.level, before.data.user.level, "เลเวลห้ามเพิ่มซ้ำ");
  });

  let bSubmissionId = null;

  await t.test("เควสยาก: manual_review + ผู้ทำเควสอนุมัติตัวเองไม่ได้ + ผู้สร้างอนุมัติคนอื่นได้", async () => {
    const create = await api("/quests", {
      method: "POST", cookie: cookieA,
      body: {
        title: "ทำโปรเจกต์โค้ดเล็ก ๆ ให้เสร็จ", description: "ทำโปรเจกต์โค้ดจริง 1 อัน อธิบายสิ่งที่ทำ",
        type: "skill", difficulty: "hard",
      },
    });
    assert.equal(create.status, 201);
    assert.equal(create.data.verification, "manual_review", "เควสยากต้องเป็น manual_review");
    assert.equal(create.data.exp_reward, 200);
    const questId = create.data.id;

    await api("/me/onboarding", {
      method: "POST", cookie: cookieB,
      body: { display_name: "เทสเตอร์ B", birthdate: "2004-01-01", interests: [] },
    });
    const joinB = await api("/quests/" + questId + "/join", { method: "POST", cookie: cookieB });
    assert.equal(joinB.status, 201);
    const subB = await api("/quests/" + questId + "/submit", {
      method: "POST", cookie: cookieB,
      body: { evidence: "ทำเกมทายตัวเลขด้วย JavaScript ใช้เวลา 3 ชั่วโมง โค้ด 120 บรรทัด ทดสอบผ่าน 10 ครั้ง" },
    });
    assert.equal(subB.status, 200);
    assert.equal(subB.data.submission.status, "submitted");
    assert.equal(subB.data.exp_gained, 0);
    bSubmissionId = subB.data.submission.id;

    // B ไม่ใช่ผู้สร้างเควส → ตัดสินไม่ได้
    const decByB = await api("/quest-submissions/" + bSubmissionId + "/decision", { method: "POST", cookie: cookieB, body: { approve: true } });
    assert.equal(decByB.status, 403);

    // A (ผู้สร้างเควส) ทำเควสของตัวเองแล้วอนุมัติตัวเอง → ต้องถูกบล็อก
    await api("/quests/" + questId + "/join", { method: "POST", cookie: cookieA });
    const subA = await api("/quests/" + questId + "/submit", {
      method: "POST", cookie: cookieA,
      body: { evidence: "ทำโปรเจกต์เสร็จใน 5 ชั่วโมง มี 3 ฟีเจอร์ ทดสอบผ่านทั้งหมด 20 ครั้ง" },
    });
    const decBySelf = await api("/quest-submissions/" + subA.data.submission.id + "/decision", { method: "POST", cookie: cookieA, body: { approve: true } });
    assert.equal(decBySelf.status, 403, "ผู้ทำเควสอนุมัติตัวเองไม่ได้ แม้จะเป็นผู้สร้างเควส");

    // A (ผู้สร้าง) อนุมัติของ B (คนละคน) ได้
    const beforeB = await api("/me", { cookie: cookieB });
    const approve = await api("/quest-submissions/" + bSubmissionId + "/decision", {
      method: "POST", cookie: cookieA, body: { approve: true, note: "หลักฐานละเอียดดีมาก" },
    });
    assert.equal(approve.status, 200);
    const afterB = await api("/me", { cookie: cookieB });
    // รวม 250 = 200 (เควสยาก) + 50 (first_quest) → เลเวล 3 พอดี (100+150)
    assert.equal(afterB.data.user.level, 3, "200 เควส + 50 first_quest = 250 EXP = เลเวล 3");
    assert.equal(afterB.data.user.exp, 0);
    assert.equal(afterB.data.user.xen, beforeB.data.user.xen, "ผ่านเควสยากต้องไม่ได้ XEN");
    assert.equal(afterB.data.dimensions.skill.level, 2, "มิติ skill: 200 EXP = เลเวล 2 (เหลือ 100 ในเลเวล)");
    assert.ok(afterB.data.rewards.earned.badge >= 1, "ได้เบดจ์จากการผ่านเควสครั้งแรก");
  });

  await t.test("ทุกการอนุมัติ/การยืนยันตัวตน ต้องมีใน audit_logs", async () => {
    const logs = await api("/admin/audit-logs?limit=100", { cookie: cookieAdmin });
    assert.equal(logs.status, 200);
    const actions = logs.data.map((l) => l.action);
    assert.ok(actions.includes("quest.approved"), "การอนุมัติเควสต้องถูก audit");
    assert.ok(actions.includes("identity.verified"), "การยืนยันตัวตนต้องถูก audit");
    assert.ok(logs.data.some((l) => l.actor_name), "audit log ต้องรู้ชื่อผู้กระทำ");
  });

  await t.test("XEN: มอบโดยแอดมิน + โอน P2P ต้องยืนยันตัวตนทั้งสองฝ่าย + idempotency + anti-fraud", async () => {
    const meA = await api("/me", { cookie: cookieA });
    const grant = await api("/admin/users/" + meA.data.user.id + "/grant", {
      method: "POST", cookie: cookieAdmin, body: { amount: 500, reason: "ทดสอบระบบ" },
    });
    assert.equal(grant.status, 200);
    assert.equal(grant.data.balance, 500);

    // B ยังไม่ยืนยันตัวตน → โอนให้ B ไม่ได้
    const t1 = await api("/xen/transfer", { method: "POST", cookie: cookieA, body: { to_username: B.username, amount: 50 } });
    assert.equal(t1.status, 403);

    await api("/me/identity/verify", { method: "POST", cookie: cookieB, body: { identity_ref: "REF-TEST-0002" } });
    const t2 = await api("/xen/transfer", {
      method: "POST", cookie: cookieA,
      body: { to_username: B.username, amount: 50, note: "ทดสอบโอน", idempotency_key: "test-transfer-1" },
    });
    assert.equal(t2.status, 201);
    assert.equal(t2.data.balance, 450);
    assert.equal((await api("/me", { cookie: cookieB })).data.user.xen, 50);

    // โอนซ้ำด้วย idempotency key เดิม → 409 และยอดไม่ถูกขยับ
    const t3 = await api("/xen/transfer", {
      method: "POST", cookie: cookieA,
      body: { to_username: B.username, amount: 50, idempotency_key: "test-transfer-1" },
    });
    assert.equal(t3.status, 409);
    assert.equal((await api("/me", { cookie: cookieA })).data.user.xen, 450);
    assert.equal((await api("/me", { cookie: cookieB })).data.user.xen, 50);

    // anti-fraud: โอนให้ตัวเอง / เกินวงเงินต่อครั้ง / ยอดไม่พอ
    assert.equal((await api("/xen/transfer", { method: "POST", cookie: cookieA, body: { to_username: A.username, amount: 10 } })).status, 400);
    assert.equal((await api("/xen/transfer", { method: "POST", cookie: cookieA, body: { to_username: B.username, amount: 1001 } })).status, 400);
    assert.equal((await api("/xen/transfer", { method: "POST", cookie: cookieA, body: { to_username: B.username, amount: 500 } })).status, 400);

    // ledger ของ A ต้องไม่มีรายการใดที่มาจากเควส
    const wallet = await api("/wallet", { cookie: cookieA });
    assert.equal(wallet.status, 200);
    assert.equal(wallet.data.currency, "XEN");
    for (const e of wallet.data.ledger) {
      assert.ok(!/quest/i.test(e.allowed_source), `ledger ห้ามมีแหล่งจากเควส: ${e.allowed_source}`);
    }
    assert.ok(wallet.data.ledger.some((e) => e.allowed_source === "admin_grant"));
    assert.ok(wallet.data.ledger.some((e) => e.allowed_source === "p2p_transfer_out"));
  });

  await t.test("รางวัลกิจกรรมรายเดือน: นับเฉพาะเควส manual_review ที่แอดมินอนุมัติ + idempotent", async () => {
    const nat = await api("/auth/login", { method: "POST", body: { username: "nat", password: "1234" } });
    cookieNat = nat.sessionCookie;
    const balBefore = (await api("/me", { cookie: cookieNat })).data.user.xen;

    // seed ของ nat มี self-check และ manual_review ที่ไม่มี reviewer แอดมิน → ต้องไม่ถูกนับ
    const beforeWallet = await api("/wallet", { cookie: cookieNat });
    assert.equal(beforeWallet.data.monthly.approved_this_month, 0, "self-check/รายการเก่าที่ไม่มีแอดมินอนุมัติต้องไม่นับ");
    const early = await api("/wallet/claim/monthly", { method: "POST", cookie: cookieNat });
    assert.equal(early.status, 400, "ยังไม่ถึง 3 เควสที่เข้าเงื่อนไขต้องรับไม่ได้");

    // ผู้สร้างเควสที่ไม่ใช่แอดมินอนุมัติให้ B → ต้องไม่นับเช่นกัน
    const bWallet = await api("/wallet", { cookie: cookieB });
    assert.equal(bWallet.data.monthly.approved_this_month, 0, "ผู้สร้างเควสที่ไม่ใช่แอดมินอนุมัติต้องไม่นับ");

    // สร้างเควสกลาง/ยาก 3 อัน ให้ nat ทำ แล้วแอดมินอนุมัติ
    for (let i = 1; i <= 3; i += 1) {
      const q = await api("/quests", {
        method: "POST", cookie: cookieAdmin,
        body: {
          title: `ทดสอบรางวัลรายเดือน ${RUN} #${i}`,
          description: "เควสทดสอบสำหรับตรวจเงื่อนไขรางวัลรายเดือน",
          type: "life", difficulty: "hard",
        },
      });
      assert.equal(q.status, 201, JSON.stringify(q.data));
      assert.equal(q.data.verification, "manual_review");
      const join = await api("/quests/" + q.data.id + "/join", { method: "POST", cookie: cookieNat });
      assert.equal(join.status, 201);
      const sub = await api("/quests/" + q.data.id + "/submit", {
        method: "POST", cookie: cookieNat,
        body: { evidence: `หลักฐานทดสอบรายเดือนครั้งที่ ${i} ทำครบตามที่กำหนด ใช้เวลา 2 ชั่วโมง` },
      });
      assert.equal(sub.status, 200);
      const dec = await api("/quest-submissions/" + sub.data.submission.id + "/decision", {
        method: "POST", cookie: cookieAdmin, body: { approve: true, note: "ตรวจโดยแอดมิน" },
      });
      assert.equal(dec.status, 200);
    }

    const walletBeforeClaim = await api("/wallet", { cookie: cookieNat });
    assert.equal(walletBeforeClaim.data.monthly.approved_this_month, 3, "ต้องนับครบ 3 เควสที่แอดมินอนุมัติ");
    assert.equal(walletBeforeClaim.data.monthly.eligible, true);

    const claim = await api("/wallet/claim/monthly", { method: "POST", cookie: cookieNat });
    assert.equal(claim.status, 200);
    assert.equal(claim.data.amount, 360, "300 ฐาน + 20×3 เควสที่เข้าเงื่อนไข");
    const again = await api("/wallet/claim/monthly", { method: "POST", cookie: cookieNat });
    assert.equal(again.status, 409);
    const after = await api("/me", { cookie: cookieNat });
    assert.equal(after.data.user.xen, balBefore + 360, "รับได้ครั้งเดียวเท่านั้น");
  });

  await t.test("มาร์เก็ตเพลส: ซื้อด้วย XEN ต้องยืนยันตัวตนทั้งผู้ซื้อและผู้ขาย", async () => {
    const buy = await api("/products/1/purchase", { method: "POST", cookie: cookieA, body: { license: "personal" } });
    assert.equal(buy.status, 201);
    assert.equal(buy.data.price_paid, 180);
    assert.equal((await api("/me", { cookie: cookieA })).data.user.xen, 450 - 180);
    const natAfter = await api("/me", { cookie: cookieNat });
    assert.equal(natAfter.data.user.xen, 1200 + 360 + 180, "ผู้ขายได้รับ XEN ผ่าน ledger");

    // ผู้ซื้อที่ยังไม่ยืนยันตัวตน → 403
    const C = { username: "tester_c_" + RUN, password: TEST_PASSWORD };
    const rc = await api("/auth/register", { method: "POST", body: C });
    const buyC = await api("/products/1/purchase", { method: "POST", cookie: rc.sessionCookie, body: { license: "personal" } });
    assert.equal(buyC.status, 403);
  });

  await t.test("endpoint สาธารณะทั้งหมดไม่เคยส่งข้อมูลส่วนตัวออกไป", async () => {
    const endpoints = [
      ["/me", cookieA],
      ["/community/overview", cookieA],
      ["/users/search?q=nat", cookieA],
      ["/leaderboard", cookieA],
      ["/profiles/nat", cookieA],
      ["/quests", cookieA],
    ];
    for (const [p, ck] of endpoints) {
      const r = await api(p, { cookie: ck });
      assert.equal(r.status, 200, p);
      const raw = JSON.stringify(r.data);
      for (const secret of ["identity_ref", "password_hash", "birthdate", "email"]) {
        assert.ok(!raw.includes(secret), `${p} ต้องไม่มี ${secret}`);
      }
    }
  });

  await t.test("activity timeline และมิติความก้าวหน้ามาจากข้อมูลจริง", async () => {
    const activity = await api("/me/activity", { cookie: cookieA });
    assert.equal(activity.status, 200);
    assert.ok(activity.data.length >= 1);
    assert.ok(activity.data.some((e) => e.kind === "quest"), "ต้องมี event จากเควสที่ผ่าน");
    const progress = await api("/me/progress", { cookie: cookieA });
    assert.equal(progress.status, 200);
    assert.deepEqual(Object.keys(progress.data.dimensions).sort(),
      ["achievement", "learning", "overall_level", "skill"].sort());
  });

  await t.test("สถิติแอดมิน: XEN รวมมาจากกระเป๋าจริง ไม่ใช่คอลัมน์เก่า", async () => {
    const stats = await api("/admin/stats", { cookie: cookieAdmin });
    assert.equal(stats.status, 200);
    assert.ok("xen_total" in stats.data);
    assert.ok(!("coins_total" in stats.data));
    assert.ok(stats.data.xen_total > 0);
    assert.ok(stats.data.audit_logs > 0);
  });
});
