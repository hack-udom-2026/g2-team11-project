// Integration tests for the upgrade: age zones, moderation, privacy, Google OAuth config, admin guards
import test from "node:test";
import assert from "node:assert/strict";
import { bootWorker } from "./helpers/worker.mjs";

const RUN = Date.now().toString(36);
const TEST_PASSWORD = "test-pass-" + RUN + "-1";
const ADMIN_PASSWORD = "test-admin-" + crypto.randomUUID();

async function register(api, name, birthdate, extra = {}) {
  const username = (name + "_" + RUN).slice(0, 20).toLowerCase();
  const r = await api("/auth/register", { method: "POST", body: { username, password: TEST_PASSWORD } });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  const cookie = r.sessionCookie;
  const ob = await api("/me/onboarding", {
    method: "POST", cookie,
    body: {
      display_name: name + RUN, birthdate, interests: [],
      guardian_name: "ผู้ปกครอง " + name, guardian_email: "parent_" + name + "@example.com",
      ...extra,
    },
  });
  assert.equal(ob.status, 200, JSON.stringify(ob.data));
  return { username, cookie, displayName: name + RUN };
}

test("upgrade — age zones / moderation / privacy / admin", async (t) => {
  const worker = await bootWorker({ bindings: { ADMIN_PASSWORD } });
  const { api } = worker;
  t.after(() => worker.dispose());

  const admin = await api("/auth/login", { method: "POST", body: { username: "admin", password: ADMIN_PASSWORD } });
  assert.equal(admin.status, 200);
  const adminCookie = admin.sessionCookie;

  const child = await register(api, "child", "2018-01-01");
  const teen = await register(api, "teen", "2010-01-01");
  const adult = await register(api, "adult", "2004-01-01");

  await t.test("Google OAuth ถูกปิดไว้อย่างปลอดภัยเมื่อไม่มี secrets และ /auth/session ทำงานผ่านคุกกี้", async () => {
    const start = await api("/auth/google/start");
    assert.equal(start.status, 503);
    assert.equal(start.data.code, "GOOGLE_NOT_CONFIGURED");
    const sess = await api("/auth/session", { cookie: adult.cookie });
    assert.equal(sess.status, 200);
    assert.equal(sess.data.authenticated, true);
    assert.equal(sess.data.google_enabled, false);
    assert.equal("password_hash" in sess.data.user, false);
  });

  await t.test("ผู้ใช้ต่ำกว่า 13 ต้องระบุชื่อ/อีเมลผู้ปกครอง และรอแอดมินอนุมัติ", async () => {
    const raw = { username: "rawchild_" + RUN, password: TEST_PASSWORD };
    const rr = await api("/auth/register", { method: "POST", body: raw });
    const obNoGuardian = await api("/me/onboarding", {
      method: "POST", cookie: rr.sessionCookie,
      body: { display_name: "raw child", birthdate: "2018-04-04", interests: [] },
    });
    assert.equal(obNoGuardian.status, 400, "อายุต่ำกว่า 13 ต้องมีข้อมูลผู้ปกครอง");
    const badEmail = await api("/me/onboarding", {
      method: "POST", cookie: rr.sessionCookie,
      body: { display_name: "raw child", birthdate: "2018-04-04", interests: [], guardian_name: "Parent", guardian_email: "bad" },
    });
    assert.equal(badEmail.status, 400);

    const meChild = await api("/me", { cookie: child.cookie });
    assert.equal(meChild.data.age_zone, "under13");
    assert.equal(meChild.data.guardian_consent_required, true);
    assert.equal(meChild.data.guardian_name, "ผู้ปกครอง child");
    assert.equal(meChild.data.guardian_mail, "parent_child@example.com");
    const blocked = await api("/posts", { method: "POST", cookie: child.cookie, body: { content: "test child post" } });
    assert.equal(blocked.status, 403);
    assert.equal(blocked.data.code, "GUARDIAN_CONSENT_REQUIRED");
    const queue = await api("/admin/guardian-pending", { cookie: adminCookie });
    assert.equal(queue.status, 200);
    const row = queue.data.find((u) => u.username === child.username);
    assert.ok(row, "child should be in guardian queue");
    assert.equal(row.guardian_name, "ผู้ปกครอง child");
    assert.equal(row.guardian_email, "parent_child@example.com");
    const approve = await api("/admin/users/" + row.id + "/guardian-consent", {
      method: "POST", cookie: adminCookie, body: { approve: true, note: "ผู้ปกครองยืนยันทางโทรศัพท์" },
    });
    assert.equal(approve.status, 200);
    const after = await api("/me", { cookie: child.cookie });
    assert.equal(after.data.guardian_consent_required, false);
    assert.equal(after.data.guardian_consent_at !== null, true);
    assert.equal(after.data.guardian_status, "approved");
    const audit = await api("/admin/audit-logs?limit=50", { cookie: adminCookie });
    assert.ok(audit.data.some((l) => l.action === "guardian.consented"));

    // ปฏิเสธคำขอผู้ปกครอง + ผู้ใช้แก้ไขข้อมูลผู้ปกครองแล้วส่งใหม่ได้
    const rejected = await register(api, "rejchild", "2018-05-05");
    const rejMe = await api("/me", { cookie: rejected.cookie });
    const beforeQueue = await api("/admin/guardian-pending", { cookie: adminCookie });
    assert.ok(beforeQueue.data.some((u) => u.username === rejected.username));
    const rejectRes = await api("/admin/users/" + rejMe.data.user.id + "/guardian-consent", {
      method: "POST", cookie: adminCookie, body: { approve: false, note: "ติดต่อผู้ปกครองไม่ได้" },
    });
    assert.equal(rejectRes.status, 200);
    assert.equal(rejectRes.data.guardian_status, "rejected");
    const afterReject = await api("/me", { cookie: rejected.cookie });
    assert.equal(afterReject.data.guardian_consent_required, true);
    assert.equal(afterReject.data.guardian_status, "rejected");
    const queueAfterReject = await api("/admin/guardian-pending", { cookie: adminCookie });
    assert.equal(queueAfterReject.data.some((u) => u.username === rejected.username), false);
    const resubmit = await api("/me/guardian", {
      method: "PUT", cookie: rejected.cookie,
      body: { guardian_name: "ผู้ปกครองใหม่", guardian_email: "new_parent@example.com" },
    });
    assert.equal(resubmit.status, 200);
    const queueAfterResubmit = await api("/admin/guardian-pending", { cookie: adminCookie });
    const resubmittedRow = queueAfterResubmit.data.find((u) => u.username === rejected.username);
    assert.ok(resubmittedRow && resubmittedRow.guardian_email === "new_parent@example.com");
  });

  await t.test("ปฏิเสธเควสต้องระบุเหตุผล และเหตุผลถูกบันทึกให้ผู้ทำเควสเห็น", async () => {
    const q = await api("/quests", {
      method: "POST", cookie: adult.cookie,
      body: { title: "เควสทดสอบเหตุผลปฏิเสธ " + RUN, description: "ทดสอบ", type: "skill", difficulty: "medium" },
    });
    assert.equal(q.status, 201);
    await api("/quests/" + q.data.id + "/join", { method: "POST", cookie: teen.cookie });
    const sub = await api("/quests/" + q.data.id + "/submit", {
      method: "POST", cookie: teen.cookie,
      body: { evidence: "หลักฐานสำหรับทดสอบการปฏิเสธโดยต้องมีเหตุผล ใช้เวลา 2 ชั่วโมง" },
    });
    const noReason = await api("/quest-submissions/" + sub.data.submission.id + "/decision", {
      method: "POST", cookie: adult.cookie, body: { approve: false, note: "  " },
    });
    assert.equal(noReason.status, 400, "ต้องระบุเหตุผลเมื่อปฏิเสธ");
    const ok = await api("/quest-submissions/" + sub.data.submission.id + "/decision", {
      method: "POST", cookie: adult.cookie, body: { approve: false, note: "หลักฐานยังไม่ชัดเจน กรุณาแนบรายละเอียดเพิ่ม" },
    });
    assert.equal(ok.status, 200);
    const questData = await api("/quests/" + q.data.id, { cookie: teen.cookie });
    assert.match(questData.data.my_submission.note, /หลักฐานยังไม่ชัดเจน/);
  });

  await t.test("แนบรูปหลักฐาน: ตรวจชนิด/ขนาดไม่เกิน 1MB และลบรูปหลังผู้ตรวจตัดสิน", async () => {
    const q = await api("/quests", {
      method: "POST", cookie: adult.cookie,
      body: { title: "เควสทดสอบแนบรูป " + RUN, description: "ทดสอบ", type: "life", difficulty: "medium" },
    });
    assert.equal(q.status, 201);
    await api("/quests/" + q.data.id + "/join", { method: "POST", cookie: teen.cookie });
    const evidenceText = "ทำกิจกรรมตามเควสและแนบรูปเป็นหลักฐาน ใช้เวลา 30 นาที";
    const badType = await api("/quests/" + q.data.id + "/submit", {
      method: "POST", cookie: teen.cookie,
      body: { evidence: evidenceText, evidence_image: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=" },
    });
    assert.equal(badType.status, 400);
    const tooBig = await api("/quests/" + q.data.id + "/submit", {
      method: "POST", cookie: teen.cookie,
      body: { evidence: evidenceText, evidence_image: "data:image/jpeg;base64," + "A".repeat(1000001) },
    });
    assert.equal(tooBig.status, 400);
    const tinyPng = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZlGQAAAAASUVORK5CYII=";
    const sub = await api("/quests/" + q.data.id + "/submit", {
      method: "POST", cookie: teen.cookie,
      body: { evidence: evidenceText, evidence_image: tinyPng },
    });
    assert.equal(sub.status, 200, JSON.stringify(sub.data));
    assert.equal(sub.data.submission.evidence_image, tinyPng);
    const attempts = await api("/admin/attempts", { cookie: adminCookie });
    const row = attempts.data.find((a) => a.id === sub.data.submission.id);
    assert.ok(row && row.evidence_image === tinyPng, "admin queue ต้องแสดงรูปหลักฐาน");
    const ownerQuest = await api("/quests/" + q.data.id, { cookie: adult.cookie });
    assert.ok(ownerQuest.data.pending.some((p) => p.id === sub.data.submission.id && p.evidence_image === tinyPng));
    const decide = await api("/quest-submissions/" + sub.data.submission.id + "/decision", {
      method: "POST", cookie: adult.cookie, body: { approve: true, note: "หลักฐานชัดเจน" },
    });
    assert.equal(decide.status, 200);
    const after = await api("/quests/" + q.data.id, { cookie: teen.cookie });
    assert.equal(after.data.my_submission.evidence_image, "", "ต้องลบรูปหลักฐานหลังตรวจ");
  });

  let minorPostId = null;
  await t.test("โพสต์ของผู้ใช้อายุต่ำกว่า 18 ต้องรออนุมัติ และไม่ปรากฏในฟีดจนกว่าแอดมินจะอนุมัติ", async () => {
    const post = await api("/posts", { method: "POST", cookie: teen.cookie, body: { content: "teen pending post " + RUN, type: "general" } });
    assert.equal(post.status, 201);
    assert.equal(post.data.status, "pending");
    minorPostId = post.data.id;
    const adultFeed = await api("/posts?feed=latest&limit=20", { cookie: adult.cookie });
    assert.equal(adultFeed.data.some((p) => p.id === minorPostId), false);
    const ownFeed = await api("/posts?feed=latest&limit=20", { cookie: teen.cookie });
    assert.equal(ownFeed.data.some((p) => p.id === minorPostId), true);
    const queue = await api("/admin/posts?status=pending", { cookie: adminCookie });
    assert.ok(queue.data.some((p) => p.id === minorPostId));
    const ok = await api("/admin/posts/" + minorPostId + "/moderate", { method: "POST", cookie: adminCookie, body: { approve: true } });
    assert.equal(ok.status, 200);
    const feedAfter = await api("/posts?feed=latest&limit=20", { cookie: adult.cookie });
    assert.equal(feedAfter.data.some((p) => p.id === minorPostId), true);
    const postObj = feedAfter.data.find((p) => p.id === minorPostId);
    assert.equal(postObj.status, "approved");
    assert.equal("username" in postObj, false, "public post must not expose username");
  });

  await t.test("คอมเมนต์ของผู้ใช้อายุต่ำกว่า 18 รออนุมัติ", async () => {
    const c = await api("/posts/1/comments", { method: "POST", cookie: teen.cookie, body: { content: "teen comment " + RUN } });
    assert.equal(c.status, 201);
    assert.equal(c.data.status, "pending");
    const queue = await api("/admin/comments?status=pending", { cookie: adminCookie });
    assert.ok(queue.data.some((x) => x.id === c.data.id));
    const ok = await api("/admin/comments/" + c.data.id + "/moderate", { method: "POST", cookie: adminCookie, body: { approve: true } });
    assert.equal(ok.status, 200);
    const list = await api("/posts/1/comments", { cookie: adult.cookie });
    assert.ok(list.data.some((x) => x.id === c.data.id && x.status === "approved"));
  });

  await t.test("สินค้าใหม่ต้องรอแอดมินอนุมัติก่อนแสดงข้ามโซน", async () => {
    const desc = "รายละเอียดสินค้าทดสอบความยาวพอสมควร เพื่อให้ผ่านเงื่อนไขการสร้างสินค้าในระบบมาร์เก็ตเพลสของเรา";
    const created = await api("/products", { method: "POST", cookie: adult.cookie, body: { title: "สินค้ารออนุมัติ " + RUN, type: "guide", description: desc, price: 120 } });
    assert.equal(created.status, 201);
    assert.equal(created.data.status, "pending");
    const listBefore = await api("/products", { cookie: child.cookie });
    assert.equal(listBefore.data.some((p) => p.id === created.data.id), false);
    const approve = await api("/admin/products/" + created.data.id + "/moderate", { method: "POST", cookie: adminCookie, body: { approve: true } });
    assert.equal(approve.status, 200);
    const listAfter = await api("/products", { cookie: child.cookie });
    assert.ok(listAfter.data.some((p) => p.id === created.data.id), "approved product visible across zones");
  });

  await t.test("ผู้ใช้ต่ำกว่า 13 ที่ยังไม่ได้รับความยินยอมรับคำขอเพื่อนไม่ได้", async () => {
    const child2 = await register(api, "child2", "2018-02-02");
    const adultMe = await api("/me", { cookie: adult.cookie });
    const childMe = await api("/me", { cookie: child2.cookie });
    const send = await api("/friends/" + childMe.data.user.id, { method: "POST", cookie: adult.cookie });
    assert.equal(send.status, 201);
    const accept = await api("/friends/" + adultMe.data.user.id + "/accept", { method: "POST", cookie: child2.cookie });
    assert.equal(accept.status, 403);
    assert.equal(accept.data.code, "GUARDIAN_CONSENT_REQUIRED");
  });

  await t.test("หน้าสาธารณะแสดงเฉพาะชื่อเล่น และ visibility ถูกบังคับจริง", async () => {
    const pub = await api("/profiles/" + adult.username, { cookie: child.cookie });
    assert.equal(pub.status, 200);
    assert.deepEqual(Object.keys(pub.data).sort(), ["display_name", "verified"]);
    assert.equal(pub.data.display_name, adult.displayName);
    assert.equal(JSON.stringify(pub.data).includes(adult.username), false);
    const lb = await api("/leaderboard", { cookie: child.cookie });
    assert.equal(lb.status, 200);
    assert.equal(JSON.stringify(lb.data).includes('"username"'), false);
    const upd = await api("/profile", { method: "PUT", cookie: adult.cookie, body: { visibility: "private" } });
    assert.equal(upd.status, 200);
    const hidden = await api("/profiles/" + adult.username, { cookie: child.cookie });
    assert.equal(hidden.status, 404);
    const own = await api("/profiles/" + adult.username, { cookie: adult.cookie });
    assert.equal(own.status, 200);
  });

  await t.test("แอดมินหลายคนได้ แต่กันไม่ให้ปลดสิทธิ์ตัวเอง/แอดมินคนสุดท้าย", async () => {
    const selfDemote = await api("/admin/users/1/role", { method: "POST", cookie: adminCookie, body: { role: "user" } });
    assert.equal(selfDemote.status, 400);
    const users = await api("/admin/users", { cookie: adminCookie });
    const adultRow = users.data.find((u) => u.username === adult.username);
    const promote = await api("/admin/users/" + adultRow.id + "/role", { method: "POST", cookie: adminCookie, body: { role: "admin" } });
    assert.equal(promote.status, 200);
    const promote2 = await api("/admin/users/" + adultRow.id + "/role", { method: "POST", cookie: adminCookie, body: { role: "user" } });
    assert.equal(promote2.status, 200);
    const adminCount = await api("/admin/stats", { cookie: adminCookie });
    assert.ok(adminCount.data.users >= 4);
  });

  await t.test("ตารางแอดมิน: ค้นหา/กรอง/แบ่งหน้า และคิวสินค้าแยกสถานะ", async () => {
    const p1 = await api("/admin/users?paginated=1&limit=2&page=1", { cookie: adminCookie });
    assert.equal(p1.status, 200);
    assert.ok(Array.isArray(p1.data.items) && p1.data.items.length === 2, "page 1 ต้องมี 2 รายการ");
    assert.ok(p1.data.total >= 4 && p1.data.pages >= 2, "ต้องมี total/pages");
    const p2 = await api("/admin/users?paginated=1&limit=2&page=2", { cookie: adminCookie });
    assert.notEqual(p1.data.items[0].id, p2.data.items[0].id, "page 2 ต้องเป็นคนละรายการ");
    const searchUser = await api("/admin/users?paginated=1&q=adult&role=user", { cookie: adminCookie });
    assert.equal(searchUser.status, 200);
    assert.ok(searchUser.data.items.length >= 1 && searchUser.data.items.every((u) => u.username.includes("adult") || u.display_name.includes("adult")));
    const auditSearch = await api("/admin/audit-logs?paginated=1&limit=3&q=guardian", { cookie: adminCookie });
    assert.equal(auditSearch.status, 200);
    assert.ok(Array.isArray(auditSearch.data.items) && auditSearch.data.items.length <= 3);
    assert.ok(auditSearch.data.total >= 1);
    const auditAction = await api("/admin/audit-logs?paginated=1&action=guardian.rejected", { cookie: adminCookie });
    assert.equal(auditAction.status, 200);
    assert.ok(auditAction.data.items.length >= 1 && auditAction.data.items.every((l) => l.action === "guardian.rejected"));

    const desc = "รายละเอียดสินค้าทดสอบคิวแอดมินให้ยาวพอผ่านเงื่อนไขการสร้างสินค้าในระบบมาร์เก็ตเพลส";
    const created = await api("/products", { method: "POST", cookie: adult.cookie, body: { title: "สินค้าคิวทดสอบ " + RUN, type: "guide", description: desc, price: 90 } });
    assert.equal(created.status, 201);
    const pendingList = await api("/admin/products?paginated=1&status=pending", { cookie: adminCookie });
    assert.equal(pendingList.status, 200);
    assert.ok(pendingList.data.items.some((p) => p.id === created.data.id), "คิวรออนุมัติต้องมีสินค้าใหม่");
    const defaultList = await api("/admin/products", { cookie: adminCookie });
    assert.ok(Array.isArray(defaultList.data) && defaultList.data.every((p) => p.status === "pending"), "ค่าเริ่มต้นต้องเป็นคิว pending เท่านั้น");
    const approve = await api("/admin/products/" + created.data.id + "/moderate", { method: "POST", cookie: adminCookie, body: { approve: true } });
    assert.equal(approve.status, 200);
    const pendingAfter = await api("/admin/products?paginated=1&status=pending&q=" + encodeURIComponent("สินค้าคิวทดสอบ " + RUN), { cookie: adminCookie });
    assert.equal(pendingAfter.data.items.length, 0, "อนุมัติแล้วต้องออกจากคิว pending");
    const activeList = await api("/admin/products?paginated=1&status=active&q=" + encodeURIComponent("สินค้าคิวทดสอบ " + RUN), { cookie: adminCookie });
    assert.ok(activeList.data.items.some((p) => p.id === created.data.id));
  });
});
