// Phase 5 — complete user flows on a fresh preview database
import test from "node:test";
import assert from "node:assert/strict";
import { bootWorker } from "./helpers/worker.mjs";

const RUN = Date.now().toString(36);
const ADMIN_PASSWORD = "test-admin-" + crypto.randomUUID();
const PASSWORD = "flow-pass-" + RUN;

async function registerUser(api, prefix, name) {
  const username = (prefix + "_" + RUN).slice(0, 20);
  const reg = await api("/auth/register", { method: "POST", body: { username, password: PASSWORD } });
  assert.equal(reg.status, 201, JSON.stringify(reg.data));
  const cookie = reg.sessionCookie;
  const ob = await api("/me/onboarding", {
    method: "POST", cookie,
    body: { display_name: name, birthdate: "2000-01-01", interests: ["technology", "life"] },
  });
  assert.equal(ob.status, 200, JSON.stringify(ob.data));
  const me = await api("/me", { cookie });
  return { username, cookie, id: me.data.user.id, displayName: name };
}

test("Phase 5 — user flows: profile, skills, community, market, rewards and logout", async (t) => {
  const worker = await bootWorker({ bindings: { ADMIN_PASSWORD, SEED_DEMO: "true" } });
  const { api } = worker;
  t.after(() => worker.dispose());

  const admin = await api("/auth/login", { method: "POST", body: { username: "admin", password: ADMIN_PASSWORD } });
  assert.equal(admin.status, 200);
  const adminCookie = admin.sessionCookie;
  const A = await registerUser(api, "flowa", "Flow A");
  const B = await registerUser(api, "flowb", "Flow B");

  await t.test("โปรไฟล์ + ธีม + ยศ + ยืนยันตัวตน", async () => {
    const upd = await api("/me", { method: "PUT", cookie: A.cookie, body: { display_name: "Flow A2", bio: "hello", world_theme: "emerald" } });
    assert.equal(upd.status, 200);
    assert.equal(upd.data.user.world_theme, "emerald");
    const prof = await api("/profile", { method: "PUT", cookie: A.cookie, body: {
      display_name: "Flow A2", username: A.username, bio: "hello", visibility: "public", world_theme: "copper", avatar_url: "preset:nova",
    } });
    assert.equal(prof.status, 200, JSON.stringify(prof.data));
    const got = await api("/profile", { cookie: A.cookie });
    assert.equal(got.data.profile.world_theme, "copper");
    assert.equal(got.data.profile.avatar_url, "preset:nova");

    const verify = await api("/me/identity/verify", { method: "POST", cookie: A.cookie, body: { identity_ref: "DEMO-FLOW-A" } });
    assert.equal(verify.status, 200);
    const rewards = await api("/rewards", { cookie: A.cookie });
    const title = rewards.data.rewards.find((r) => r.code === "title_verified");
    assert.ok(title && title.earned_at);
    const setTitle = await api("/me/title", { method: "POST", cookie: A.cookie, body: { reward_id: title.id } });
    assert.equal(setTitle.status, 200);
    const meAfter = await api("/me", { cookie: A.cookie });
    assert.equal(meAfter.data.user.active_title.name, title.name);
  });

  await t.test("เควส self-check + แต้มสกิล + ปลดล็อกสกิล + skill preferences + Nova AI", async () => {
    const join = await api("/quests/1/join", { method: "POST", cookie: A.cookie });
    assert.equal(join.status, 201);
    const sub = await api("/quests/1/submit", { method: "POST", cookie: A.cookie, body: { evidence: "อ่านหนังสือ 30 นาที จบ 2 บท" } });
    assert.equal(sub.status, 200);
    assert.equal(sub.data.submission.status, "approved");
    const me = await api("/me", { cookie: A.cookie });
    assert.ok(me.data.user.skill_points >= 1, "เลเวลอัปต้องได้แต้มสกิล");
    const unlock = await api("/skills/1/unlock", { method: "POST", cookie: A.cookie });
    assert.equal(unlock.status, 200, JSON.stringify(unlock.data));
    const dup = await api("/skills/1/unlock", { method: "POST", cookie: A.cookie });
    assert.equal(dup.status, 409);
    const pref = await api("/skill-preferences/technology", {
      method: "PUT", cookie: A.cookie, body: { is_active: true, focus_weight: 0.8 },
    });
    assert.equal(pref.status, 200);
    assert.equal(pref.data.skill_domain, "technology");
    const prefs = await api("/skill-preferences", { cookie: A.cookie });
    assert.equal(prefs.status, 200);
    assert.ok(Array.isArray(prefs.data.preferences));
    const chat = await api("/companion", { method: "POST", cookie: A.cookie, body: { message: "แนะนำเควสหน่อย" } });
    assert.equal(chat.status, 200);
    assert.equal(chat.data.agent, "quest");
    assert.ok(chat.data.content.length > 10);
  });

  let postId = null;
  let commentId = null;
  await t.test("ชุมชน: โพสต์/แก้ไข/ลบ, react, vote, bookmark, comment/reply, poll", async () => {
    const create = await api("/posts", {
      method: "POST", cookie: A.cookie,
      body: { type: "discussion", title: "หัวข้อทดสอบ " + RUN, content: "เนื้อหาทดสอบโพสต์", category: "technology", visibility: "public", tags: "test,flow" },
    });
    assert.equal(create.status, 201, JSON.stringify(create.data));
    assert.equal(create.data.status, "approved");
    postId = create.data.id;
    assert.equal((await api("/posts/" + postId, { cookie: B.cookie })).status, 200);
    assert.equal((await api("/posts/" + postId + "/react", { method: "POST", cookie: B.cookie, body: { type: "like" } })).data.my_reaction, "like");
    assert.equal((await api("/posts/" + postId + "/vote", { method: "POST", cookie: B.cookie, body: { value: 1 } })).data.my_vote, 1);
    assert.equal((await api("/posts/" + postId + "/bookmark", { method: "POST", cookie: B.cookie })).data.bookmarked, true);
    const comment = await api("/posts/" + postId + "/comments", { method: "POST", cookie: B.cookie, body: { content: "คอมเมนต์ทดสอบ" } });
    assert.equal(comment.status, 201);
    commentId = comment.data.id;
    const reply = await api("/posts/" + postId + "/comments", { method: "POST", cookie: A.cookie, body: { content: "ตอบกลับ", parent_id: commentId } });
    assert.equal(reply.status, 201);
    const detail = await api("/posts/" + postId, { cookie: A.cookie });
    assert.equal(detail.data.comments.length, 2);

    const poll = await api("/posts", {
      method: "POST", cookie: A.cookie,
      body: { type: "poll", title: "โพลล์ทดสอบ " + RUN, content: "เลือกข้อ", category: "life", visibility: "public", poll_options: "ตัวเลือก 1\nตัวเลือก 2" },
    });
    assert.equal(poll.status, 201);
    const votePoll = await api("/posts/" + poll.data.id + "/poll", { method: "POST", cookie: B.cookie, body: { option: 0 } });
    assert.equal(votePoll.status, 200);
    assert.equal(votePoll.data.my_poll_vote, 0);
    const pollDetail = await api("/posts/" + poll.data.id, { cookie: B.cookie });
    assert.ok(pollDetail.data.post.poll_counts["0"] >= 1);

    const editOther = await api("/posts/" + postId, { method: "PUT", cookie: B.cookie, body: { title: "แก้ของคนอื่น" } });
    assert.equal(editOther.status, 403);
    const edit = await api("/posts/" + postId, { method: "PUT", cookie: A.cookie, body: { title: "หัวข้อแก้ไข " + RUN } });
    assert.equal(edit.status, 200);
    assert.equal(edit.data.title, "หัวข้อแก้ไข " + RUN);
    const delOther = await api("/posts/" + postId, { method: "DELETE", cookie: B.cookie });
    assert.equal(delOther.status, 403);
    const temp = await api("/posts", { method: "POST", cookie: A.cookie, body: { type: "general", content: "ลบได้" } });
    assert.equal((await api("/posts/" + temp.data.id, { method: "DELETE", cookie: A.cookie })).status, 204);
    assert.equal((await api("/posts/" + temp.data.id, { cookie: A.cookie })).status, 404);
  });

  await t.test("ติดตาม/เพื่อน/กลุ่ม", async () => {
    const follow = await api("/users/" + B.id + "/follow", { method: "POST", cookie: A.cookie });
    assert.equal(follow.status, 200);
    assert.equal(follow.data.following, true);
    const follows = await api("/follows", { cookie: A.cookie });
    assert.ok(follows.data.some((u) => u.id === B.id));
    const unfollow = await api("/users/" + B.id + "/follow", { method: "POST", cookie: A.cookie });
    assert.equal(unfollow.data.following, false);

    const req = await api("/friends/" + B.id, { method: "POST", cookie: A.cookie });
    assert.equal(req.status, 201);
    const accept = await api("/friends/" + A.id + "/accept", { method: "POST", cookie: B.cookie });
    assert.equal(accept.status, 200);
    const friendsB = await api("/friends", { cookie: B.cookie });
    assert.ok(friendsB.data.friends.some((u) => u.id === A.id));
    assert.equal((await api("/friends/" + A.id + "/remove", { method: "POST", cookie: B.cookie })).status, 204);

    const group = await api("/groups", {
      method: "POST", cookie: A.cookie,
      body: { name: "กลุ่มทดสอบ " + RUN, domain: "technology", visibility: "public", description: "ทดสอบกลุ่ม" },
    });
    assert.equal(group.status, 201);
    const gid = group.data.id;
    const join = await api("/groups/" + gid + "/join", { method: "POST", cookie: B.cookie });
    assert.equal(join.status, 200);
    const gpost = await api("/groups/" + gid + "/posts", { method: "POST", cookie: B.cookie, body: { content: "โพสต์ในกลุ่ม", title: "หัวข้อ" } });
    assert.equal(gpost.status, 201, JSON.stringify(gpost.data));
    const list = await api("/groups/" + gid + "/posts", { cookie: B.cookie });
    assert.ok(list.data.some((p) => p.id === gpost.data.id));
  });

  await t.test("มาร์เก็ตเพลส: ประเมินราคา/รออนุมัติ/ซื้อ/รีวิว + คลัง + XEN", async () => {
    const desc = "คำอธิบายสินค้าทดสอบความยาวพอสมควรสำหรับการประเมินราคาตามกฎอัตโนมัติในระบบ";
    const evalRes = await api("/products/evaluate", {
      method: "POST", cookie: A.cookie,
      body: { title: "สรุปทดสอบ " + RUN, type: "summary", description: desc, outline: "บทที่ 1 บทที่ 2" },
    });
    assert.equal(evalRes.status, 200);
    assert.ok(evalRes.data.price >= 50);
    const created = await api("/products", {
      method: "POST", cookie: A.cookie,
      body: { title: "สรุปทดสอบ " + RUN, type: "summary", description: desc, outline: "บทที่ 1 บทที่ 2", price: evalRes.data.price },
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.status, "pending");
    assert.equal((await api("/products/" + created.data.id, { cookie: B.cookie })).status, 404);
    const approve = await api("/admin/products/" + created.data.id + "/moderate", { method: "POST", cookie: adminCookie, body: { approve: true } });
    assert.equal(approve.status, 200);
    const verifyB = await api("/me/identity/verify", { method: "POST", cookie: B.cookie, body: { identity_ref: "DEMO-FLOW-B" } });
    assert.equal(verifyB.status, 200);
    const grant = await api("/admin/users/" + B.id + "/grant", { method: "POST", cookie: adminCookie, body: { amount: 500, reason: "ทดสอบซื้อ" } });
    assert.equal(grant.status, 200);
    const purchase = await api("/products/" + created.data.id + "/purchase", { method: "POST", cookie: B.cookie, body: { license: "personal" } });
    assert.equal(purchase.status, 201, JSON.stringify(purchase.data));
    const review = await api("/products/" + created.data.id + "/reviews", { method: "POST", cookie: B.cookie, body: { rating: 5, comment: "ดีมาก" } });
    assert.equal(review.status, 201);
    const product = await api("/products/" + created.data.id, { cookie: B.cookie });
    assert.equal(product.data.reviews.length, 1);
    const library = await api("/library", { cookie: B.cookie });
    assert.ok(library.data.some((x) => x.product_id === created.data.id));
    const transfer = await api("/xen/transfer", { method: "POST", cookie: B.cookie, body: { to_username: A.username, amount: 10, note: "ทดสอบโฟลว์" } });
    assert.equal(transfer.status, 201);
  });

  await t.test("ออกจากระบบแล้วคุกกี้เดิมใช้ไม่ได้", async () => {
    const logout = await api("/auth/logout", { method: "POST", cookie: A.cookie });
    assert.equal(logout.status, 204);
    const me = await api("/me", { cookie: A.cookie });
    assert.equal(me.status, 401);
  });
});
