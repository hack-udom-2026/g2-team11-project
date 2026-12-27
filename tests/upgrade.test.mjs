// Integration tests for the upgrade: age zones, moderation, privacy, Google OAuth config, admin guards
import test from "node:test";
import assert from "node:assert/strict";
import { bootWorker } from "./helpers/worker.mjs";

const RUN = Date.now().toString(36);

async function register(api, name, birthdate) {
  const username = (name + "_" + RUN).slice(0, 20).toLowerCase();
  const r = await api("/auth/register", { method: "POST", body: { username, password: "12345" } });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  const token = r.data.token;
  const ob = await api("/me/onboarding", {
    method: "POST", token,
    body: { display_name: name + RUN, birthdate, interests: [] },
  });
  assert.equal(ob.status, 200, JSON.stringify(ob.data));
  return { username, token, displayName: name + RUN };
}

test("upgrade — age zones / moderation / privacy / admin", async (t) => {
  const worker = await bootWorker();
  const { api } = worker;
  t.after(() => worker.dispose());

  const admin = await api("/auth/login", { method: "POST", body: { username: "admin", password: "admin123" } });
  assert.equal(admin.status, 200);
  const adminToken = admin.data.token;

  const child = await register(api, "child", "2018-01-01");
  const teen = await register(api, "teen", "2010-01-01");
  const adult = await register(api, "adult", "2004-01-01");

  await t.test("Google OAuth ถูกปิดไว้อย่างปลอดภัยเมื่อไม่มี secrets และ /auth/session ทำงานผ่านคุกกี้", async () => {
    const start = await api("/auth/google/start");
    assert.equal(start.status, 503);
    assert.equal(start.data.code, "GOOGLE_NOT_CONFIGURED");
    const sess = await api("/auth/session", { token: adult.token });
    assert.equal(sess.status, 200);
    assert.equal(sess.data.authenticated, true);
    assert.equal(sess.data.google_enabled, false);
    assert.equal("password_hash" in sess.data.user, false);
  });

  await t.test("ผู้ใช้ต่ำกว่า 13 ต้องรอผู้ปกครอง: โพสต์ถูกบล็อกจนแอดมินอนุมัติ", async () => {
    const meChild = await api("/me", { token: child.token });
    assert.equal(meChild.data.age_zone, "under13");
    assert.equal(meChild.data.guardian_consent_required, true);
    const blocked = await api("/posts", { method: "POST", token: child.token, body: { content: "test child post" } });
    assert.equal(blocked.status, 403);
    assert.equal(blocked.data.code, "GUARDIAN_CONSENT_REQUIRED");
    const queue = await api("/admin/guardian-pending", { token: adminToken });
    assert.equal(queue.status, 200);
    const row = queue.data.find((u) => u.username === child.username);
    assert.ok(row, "child should be in guardian queue");
    const approve = await api("/admin/users/" + row.id + "/guardian-consent", {
      method: "POST", token: adminToken, body: { approve: true, note: "ผู้ปกครองยืนยันทางโทรศัพท์" },
    });
    assert.equal(approve.status, 200);
    const after = await api("/me", { token: child.token });
    assert.equal(after.data.guardian_consent_required, false);
    assert.equal(after.data.guardian_consent_at !== null, true);
    const audit = await api("/admin/audit-logs?limit=50", { token: adminToken });
    assert.ok(audit.data.some((l) => l.action === "guardian.consented"));
  });

  let minorPostId = null;
  await t.test("โพสต์ของผู้ใช้อายุต่ำกว่า 18 ต้องรออนุมัติ และไม่ปรากฏในฟีดจนกว่าแอดมินจะอนุมัติ", async () => {
    const post = await api("/posts", { method: "POST", token: teen.token, body: { content: "teen pending post " + RUN, type: "general" } });
    assert.equal(post.status, 201);
    assert.equal(post.data.status, "pending");
    minorPostId = post.data.id;
    const adultFeed = await api("/posts?feed=latest&limit=20", { token: adult.token });
    assert.equal(adultFeed.data.some((p) => p.id === minorPostId), false);
    const ownFeed = await api("/posts?feed=latest&limit=20", { token: teen.token });
    assert.equal(ownFeed.data.some((p) => p.id === minorPostId), true);
    const queue = await api("/admin/posts?status=pending", { token: adminToken });
    assert.ok(queue.data.some((p) => p.id === minorPostId));
    const ok = await api("/admin/posts/" + minorPostId + "/moderate", { method: "POST", token: adminToken, body: { approve: true } });
    assert.equal(ok.status, 200);
    const feedAfter = await api("/posts?feed=latest&limit=20", { token: adult.token });
    assert.equal(feedAfter.data.some((p) => p.id === minorPostId), true);
    const postObj = feedAfter.data.find((p) => p.id === minorPostId);
    assert.equal(postObj.status, "approved");
    assert.equal("username" in postObj, false, "public post must not expose username");
  });

  await t.test("คอมเมนต์ของผู้ใช้อายุต่ำกว่า 18 รออนุมัติ", async () => {
    const c = await api("/posts/1/comments", { method: "POST", token: teen.token, body: { content: "teen comment " + RUN } });
    assert.equal(c.status, 201);
    assert.equal(c.data.status, "pending");
    const queue = await api("/admin/comments?status=pending", { token: adminToken });
    assert.ok(queue.data.some((x) => x.id === c.data.id));
    const ok = await api("/admin/comments/" + c.data.id + "/moderate", { method: "POST", token: adminToken, body: { approve: true } });
    assert.equal(ok.status, 200);
    const list = await api("/posts/1/comments", { token: adult.token });
    assert.ok(list.data.some((x) => x.id === c.data.id && x.status === "approved"));
  });

  await t.test("สินค้าใหม่ต้องรอแอดมินอนุมัติก่อนแสดงข้ามโซน", async () => {
    const desc = "รายละเอียดสินค้าทดสอบความยาวพอสมควร เพื่อให้ผ่านเงื่อนไขการสร้างสินค้าในระบบมาร์เก็ตเพลสของเรา";
    const created = await api("/products", { method: "POST", token: adult.token, body: { title: "สินค้ารออนุมัติ " + RUN, type: "guide", description: desc, price: 120 } });
    assert.equal(created.status, 201);
    assert.equal(created.data.status, "pending");
    const listBefore = await api("/products", { token: child.token });
    assert.equal(listBefore.data.some((p) => p.id === created.data.id), false);
    const approve = await api("/admin/products/" + created.data.id + "/moderate", { method: "POST", token: adminToken, body: { approve: true } });
    assert.equal(approve.status, 200);
    const listAfter = await api("/products", { token: child.token });
    assert.ok(listAfter.data.some((p) => p.id === created.data.id), "approved product visible across zones");
  });

  await t.test("หน้าสาธารณะแสดงเฉพาะชื่อเล่น และ visibility ถูกบังคับจริง", async () => {
    const pub = await api("/profiles/" + adult.username, { token: child.token });
    assert.equal(pub.status, 200);
    assert.deepEqual(Object.keys(pub.data).sort(), ["display_name", "verified"]);
    assert.equal(pub.data.display_name, adult.displayName);
    assert.equal(JSON.stringify(pub.data).includes(adult.username), false);
    const lb = await api("/leaderboard", { token: child.token });
    assert.equal(lb.status, 200);
    assert.equal(JSON.stringify(lb.data).includes('"username"'), false);
    const upd = await api("/profile", { method: "PUT", token: adult.token, body: { visibility: "private" } });
    assert.equal(upd.status, 200);
    const hidden = await api("/profiles/" + adult.username, { token: child.token });
    assert.equal(hidden.status, 404);
    const own = await api("/profiles/" + adult.username, { token: adult.token });
    assert.equal(own.status, 200);
  });

  await t.test("แอดมินหลายคนได้ แต่กันไม่ให้ปลดสิทธิ์ตัวเอง/แอดมินคนสุดท้าย", async () => {
    const selfDemote = await api("/admin/users/1/role", { method: "POST", token: adminToken, body: { role: "user" } });
    assert.equal(selfDemote.status, 400);
    const users = await api("/admin/users", { token: adminToken });
    const adultRow = users.data.find((u) => u.username === adult.username);
    const promote = await api("/admin/users/" + adultRow.id + "/role", { method: "POST", token: adminToken, body: { role: "admin" } });
    assert.equal(promote.status, 200);
    const promote2 = await api("/admin/users/" + adultRow.id + "/role", { method: "POST", token: adminToken, body: { role: "user" } });
    assert.equal(promote2.status, 200);
    const adminCount = await api("/admin/stats", { token: adminToken });
    assert.ok(adminCount.data.users >= 4);
  });
});
