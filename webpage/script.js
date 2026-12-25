let token = localStorage.getItem("lu_token") || null;
let me = null;

const QUEST_TYPE_LABEL = { daily: "ประจำวัน", learning: "การเรียนรู้", skill: "ทักษะ", life: "ชีวิต", challenge: "ท้าทาย", longterm: "ระยะยาว" };
const DIFF_LABEL = { easy: "ง่าย", medium: "กลาง", hard: "ยาก" };
const VERIFY_LABEL = { self: "ยืนยันด้วยตนเอง", evidence: "ส่งหลักฐานให้ตรวจ", ai: "AI ตรวจสอบ" };
const PRODUCT_TYPE_LABEL = { summary: "สรุป", material: "เอกสารเรียน", template: "เทมเพลต", guide: "ไกด์", ebook: "อีบุ๊ก", course: "คอร์ส" };
const LICENSE_INFO = [
  ["personal", "ใช้ส่วนตัว", 1, "ใช้กับตัวเองคนเดียว"],
  ["educational", "ใช้เพื่อการศึกษา", 1.5, "ใช้ในห้องเรียนหรือกลุ่มเรียนได้"],
  ["commercial", "ใช้เชิงพาณิชย์", 3, "นำไปใช้ทำรายได้ได้"],
  ["extended", "Extended", 5, "สิทธิ์ครบทุกด้าน รวมผลงานต่อยอด"],
];
const AGENT_LABEL = {
  quest: "Quest Agent", learning: "Learning Agent", verification: "Verification Agent",
  skill: "Skill Agent", companion: "Companion Agent", economy: "Economy Agent",
  marketplace: "Marketplace Agent", community: "Community Agent", progression: "Progression Agent",
};
const SKILL_CATEGORY_LABEL = { life: "ชีวิต", academic: "วิชาการ", professional: "อาชีพ", business: "ธุรกิจ", creative: "สร้างสรรค์", technology: "เทคโนโลยี", social: "สังคม" };

function esc(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function fmtDT(s) {
  if (!s) return "-";
  const d = new Date(String(s).replace(" ", "T") + "Z");
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit" }) + " " +
    d.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
}

function fmtN(n) {
  return Number(n || 0).toLocaleString("th-TH");
}

async function api(path, options = {}) {
  const opts = { method: options.method || "GET", headers: {} };
  if (token) opts.headers.Authorization = "Bearer " + token;
  if (options.body !== undefined) {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(options.body);
  }
  const res = await fetch("/api" + path, opts);
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "เกิดข้อผิดพลาด ลองอีกครั้ง");
  return data;
}

function toast(message, isError) {
  let zone = document.querySelector(".toast-zone");
  if (!zone) {
    zone = document.createElement("div");
    zone.className = "toast-zone";
    document.body.appendChild(zone);
  }
  const el = document.createElement("div");
  el.className = "toast" + (isError ? " toast-err" : "");
  el.textContent = message;
  zone.appendChild(el);
  setTimeout(() => el.remove(), 3600);
}

function go(hash) {
  location.hash = hash;
}

function avatarHtml(name) {
  const ch = String(name || "?").trim().charAt(0).toUpperCase();
  return '<span class="av">' + esc(ch) + "</span>";
}

function starsHtml(rating) {
  const r = Math.round(Number(rating || 0));
  let out = '<span class="stars">';
  for (let i = 0; i < 5; i++) {
    out += '<svg viewBox="0 0 24 24" style="' + (i < r ? "" : "opacity:.25;") + '"><path d="M12 2l2.9 6.3 6.9.6-5.2 4.6 1.5 6.8L12 16.9 5.9 20.3l1.5-6.8L2.2 8.9l6.9-.6z"/></svg>';
  }
  return out + "</span>";
}

function expBarHtml(exp, need) {
  const pct = Math.min(100, Math.round((exp / need) * 100));
  return '<div class="pc-exp"><div class="pc-exp-label"><span>EXP ' + fmtN(exp) + " / " + fmtN(need) +
    '</span><span>' + pct + '%</span></div><div class="exp-track"><div class="exp-fill" style="width:' + pct + '%"></div></div></div>';
}

function attemptBadge(status) {
  const map = {
    approved: ["s-approved", "ผ่านแล้ว"],
    rejected: ["s-rejected", "ไม่ผ่าน"],
    submitted: ["s-submitted", "รอตรวจ"],
    in_progress: ["s-inprogress", "กำลังทำ"],
  };
  const m = map[status] || ["", status];
  return '<span class="badge ' + m[0] + '">' + m[1] + "</span>";
}

function questChips(q) {
  return '<span class="badge b-' + esc(q.difficulty) + '">' + DIFF_LABEL[q.difficulty] + "</span> " +
    '<span class="badge b-' + esc(q.verification) + '">' + VERIFY_LABEL[q.verification] + "</span> " +
    '<span class="exp-chip">+' + q.exp_reward + " EXP</span>";
}

async function refreshMe() {
  if (!token) { me = null; return; }
  me = await api("/me");
  if (me && me.user) document.body.dataset.theme = me.user.world_theme || "nebula";
}

function updateNav() {
  const box = document.getElementById("navAuth");
  if (!box) return;
  if (!me) {
    box.innerHTML = '<a class="btn btn-ghost btn-sm" href="#/login">เข้าสู่ระบบ</a>' +
      '<a class="btn btn-primary btn-sm" href="#/register">สมัครสมาชิก</a>';
    return;
  }
  const u = me.user;
  const adminLink = u.role === "admin" ? '<a href="#/admin">ห้องแอดมิน</a>' : "";
  box.innerHTML =
    '<details class="user-menu"><summary>' + avatarHtml(u.display_name) +
    '<span class="um-name">' + esc(u.display_name) + '</span>' +
    '<span class="um-level">LV ' + u.level + "</span>" +
    '<span class="um-coins">' + fmtN(u.coins) + " เหรียญ</span></summary>" +
    '<div class="um-panel">' +
    '<a href="#/profile">โปรไฟล์ตัวละคร</a>' +
    '<a href="#/wallet">กระเป๋าเงิน</a>' +
    '<a href="#/settings">ตั้งค่า</a>' + adminLink +
    '<button class="danger" id="logoutBtn">ออกจากระบบ</button>' +
    "</div></details>";
}

document.getElementById("navAuth").addEventListener("click", async (e) => {
  if (e.target.id === "logoutBtn") {
    e.preventDefault();
    try { await api("/auth/logout", { method: "POST" }); } catch (err) {}
    token = null;
    localStorage.removeItem("lu_token");
    me = null;
    delete document.body.dataset.theme;
    updateNav();
    go("#/");
    toast("ออกจากระบบแล้ว แล้วพบกันใหม่นะ");
  }
});

const ROUTES = {};
const PUBLIC_ROUTES = ["", "login", "register"];

function parseHash() {
  const h = location.hash.replace(/^#\/?/, "");
  const parts = h.split("/").filter(Boolean);
  return { name: parts[0] || "", arg: parts[1] || null };
}

async function render() {
  const { name, arg } = parseHash();
  const landing = document.getElementById("landing");
  const app = document.getElementById("app");
  updateNav();
  if (!name) {
    landing.hidden = false;
    app.hidden = true;
    document.title = "LEVEL UP — เปลี่ยนชีวิตจริงให้เป็นเกม RPG";
    return;
  }
  landing.hidden = true;
  app.hidden = false;
  app.className = "app-wrap container";
  if (!PUBLIC_ROUTES.includes(name) && !token) {
    toast("กรุณาเข้าสู่ระบบก่อนเข้าใช้งาน", true);
    go("#/login");
    return;
  }
  if (token && !me && !["login", "register"].includes(name)) {
    try { await refreshMe(); } catch (err) { token = null; localStorage.removeItem("lu_token"); }
  }
  if (me && !me.user.onboarded && !["onboarding", "settings", "login", "register"].includes(name)) {
    go("#/onboarding");
    return;
  }
  const view = ROUTES[name];
  if (!view) { go("#/"); return; }
  try {
    await view(app, arg);
    window.scrollTo(0, 0);
  } catch (err) {
    app.innerHTML = '<div class="panel" style="margin-top:20px"><div class="empty">' + esc(err.message) + "</div></div>";
  }
}

window.addEventListener("hashchange", render);

function authShell(inner, title, sub) {
  return '<div class="auth-box panel"><h1 class="page-title" style="margin-bottom:6px">' + title + "</h1>" +
    (sub ? '<p class="page-sub" style="margin-bottom:18px">' + sub + "</p>" : "") + inner + "</div>";
}

ROUTES.login = async (el) => {
  document.title = "เข้าสู่ระบบ — LEVEL UP";
  el.innerHTML = authShell(
    '<form id="loginForm">' +
    '<div class="field"><label>ชื่อผู้ใช้</label><input type="text" id="username" autocomplete="username" required></div>' +
    '<div class="field"><label>รหัสผ่าน</label><input type="password" id="password" autocomplete="current-password" required></div>' +
    '<button class="btn btn-primary btn-lg" style="width:100%">เข้าสู่ระบบ</button></form>' +
    '<div class="auth-alt">ยังไม่มีบัญชี? <a href="#/register">สมัครสมาชิกฟรี</a></div>' +
    '<div class="demo-box">บัญชีทดสอบ<br><code>admin / admin123</code> (แอดมิน)<br><code>nat / 1234</code> · <code>tonkla / 1234</code> · <code>mint / 1234</code></div>',
    "เข้าสู่ระบบ",
    "กลับเข้าสู่การผจญภัยของคุณ"
  );
  el.querySelector("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const data = await api("/auth/login", {
        method: "POST",
        body: { username: el.querySelector("#username").value.trim(), password: el.querySelector("#password").value },
      });
      token = data.token;
      localStorage.setItem("lu_token", token);
      await refreshMe();
      updateNav();
      toast("ยินดีต้อนรับกลับมา " + data.user.display_name);
      go(me.user.onboarded ? "#/dashboard" : "#/onboarding");
    } catch (err) {
      toast(err.message, true);
    }
  });
};

ROUTES.register = async (el) => {
  document.title = "สมัครสมาชิก — LEVEL UP";
  el.innerHTML = authShell(
    '<form id="regForm">' +
    '<div class="field"><label>ชื่อผู้ใช้ (ภาษาอังกฤษ/ตัวเลข 3-20 ตัว)</label><input type="text" id="username" autocomplete="username" required></div>' +
    '<div class="field"><label>รหัสผ่าน (อย่างน้อย 4 ตัวอักษร)</label><input type="password" id="password" autocomplete="new-password" required></div>' +
    '<button class="btn btn-primary btn-lg" style="width:100%">สร้างตัวละคร</button></form>' +
    '<div class="auth-alt">มีบัญชีแล้ว? <a href="#/login">เข้าสู่ระบบ</a></div>',
    "สร้างตัวละครใหม่",
    "เริ่มต้นการผจญภัยครั้งใหญ่ของคุณ ฟรี ไม่มีค่าใช้จ่าย"
  );
  el.querySelector("#regForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const data = await api("/auth/register", {
        method: "POST",
        body: { username: el.querySelector("#username").value.trim(), password: el.querySelector("#password").value },
      });
      token = data.token;
      localStorage.setItem("lu_token", token);
      await refreshMe();
      updateNav();
      toast("สร้างตัวละครสำเร็จ! ตั้งค่าข้อมูลนักผจญภัยกันต่อ");
      go("#/onboarding");
    } catch (err) {
      toast(err.message, true);
    }
  });
};

ROUTES.onboarding = async (el) => {
  document.title = "เริ่มต้นใช้งาน — LEVEL UP";
  const u = me.user;
  const cats = Object.keys(SKILL_CATEGORY_LABEL);
  el.innerHTML =
    '<div class="auth-box panel" style="max-width:560px">' +
    '<h1 class="page-title" style="margin-bottom:6px">สวัสดี ' + esc(u.display_name) + "!</h1>" +
    '<p class="page-sub" style="margin-bottom:18px">ตอนนี้คุณคือนักผจญภัยเลเวล 1 — ตั้งค่า 3 อย่างนี้แล้วออกเดินทางได้เลย อายุจะใช้เลือกเควสที่เหมาะกับช่วงวัยของคุณเท่านั้น</p>' +
    '<form id="obForm">' +
    '<div class="field"><label>ชื่อที่แสดงในเกม</label><input type="text" id="display_name" value="' + esc(u.display_name) + '" required></div>' +
    '<div class="field"><label>วันเกิด (ใช้คัดเลือกเควสตามช่วงวัย)</label><input type="date" id="birthdate" required></div>' +
    '<div class="field"><label>สนใจสายสกิลไหนบ้าง (เลือกได้หลายอัน)</label><div class="chip-row" id="interestRow" style="margin-bottom:0">' +
    cats.map((c) => '<button type="button" class="chip" data-cat="' + c + '">' + SKILL_CATEGORY_LABEL[c] + "</button>").join("") +
    "</div></div>" +
    '<button class="btn btn-primary btn-lg" style="width:100%">เริ่มการผจญภัย</button></form></div>';
  el.querySelectorAll("#interestRow .chip").forEach((chip) => {
    chip.addEventListener("click", () => chip.classList.toggle("active"));
  });
  el.querySelector("#obForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const interests = [...el.querySelectorAll("#interestRow .chip.active")].map((c) => c.dataset.cat);
    try {
      await api("/me/onboarding", {
        method: "POST",
        body: {
          display_name: el.querySelector("#display_name").value.trim(),
          birthdate: el.querySelector("#birthdate").value,
          interests,
        },
      });
      await refreshMe();
      updateNav();
      toast("พร้อมแล้ว! เควสแรกรอคุณอยู่ที่แดชบอร์ด");
      go("#/dashboard");
    } catch (err) {
      toast(err.message, true);
    }
  });
};

ROUTES.dashboard = async (el) => {
  document.title = "แดชบอร์ด — LEVEL UP";
  await refreshMe();
  const u = me.user;
  const [quests, achievements] = await Promise.all([api("/quests"), api("/achievements")]);
  const active = quests.filter((q) => q.my_attempt && ["in_progress", "submitted"].includes(q.my_attempt.status));
  const recommended = quests.filter((q) => !q.my_attempt).slice(0, 4);
  const earned = achievements.filter((a) => a.earned_at);
  const quickLinks = [
    ["#/quests", "ศูนย์เควส", '<path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/>'],
    ["#/skills", "ต้นไม้สกิล", '<circle cx="12" cy="20" r="2.2"/><circle cx="6" cy="12" r="2.2"/><circle cx="18" cy="12" r="2.2"/><path d="M10.8 17.8l-3.6-4M13.2 17.8l3.6-4"/>'],
    ["#/companion", "Nova AI", '<rect x="5" y="8" width="14" height="10" rx="3"/><path d="M12 8V5.5"/><circle cx="12" cy="4" r="1.4"/>'],
    ["#/community", "ชุมชน", '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 20c0-3 2.5-5 5.5-5s5.5 2 5.5 5"/>'],
    ["#/market", "มาร์เก็ตเพลส", '<path d="M6 8h12l1 12a2 2 0 01-2 2H7a2 2 0 01-2-2l1-12z"/><path d="M9 10.5V7a3 3 0 016 0v3.5"/>'],
    ["#/wallet", "กระเป๋าเงิน", '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M16 12h3"/>'],
  ];
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">สวัสดี ' + esc(u.display_name) + "</h1>" +
    '<p class="page-sub">วันนี้คือวันที่ดีที่จะสะสม EXP</p></div>' +
    '<div class="page-actions"><a class="btn btn-primary" href="#/quests">รับเควสใหม่</a></div></div>' +
    '<div class="grid-2">' +
    '<div class="panel"><div class="pc-head">' + avatarHtml(u.display_name) +
    '<div><div style="font-weight:700">' + esc(u.display_name) + "</div>" +
    '<div class="item-sub">@' + esc(u.username) + " · อายุในเกม " + (me.user.age ?? "-") + " ปี</div></div>" +
    '<div class="pc-level"><small>LV</small><b>' + u.level + "</b></div></div>" +
    expBarHtml(u.exp, me.next_level_exp) +
    '<hr class="divider"><div class="grid-4">' +
    '<div class="stat-mini"><span>เหรียญ LU</span><b>' + fmtN(u.coins) + "</b></div>" +
    '<div class="stat-mini"><span>แต้มสกิล</span><b>' + u.skill_points + "</b></div>" +
    '<div class="stat-mini"><span>สกิลที่ปลดล็อก</span><b>' + me.unlocked_skills + "</b></div>" +
    '<div class="stat-mini"><span>อันดับทั่วโลก</span><b>#' + me.global_rank + "</b></div>" +
    "</div></div>" +
    '<div class="panel"><div class="panel-title">เควสที่แนะนำ <a class="small" href="#/quests" style="color:#67e8f9">ดูทั้งหมด</a></div>' +
    '<div class="item-rows">' +
    (recommended.length
      ? recommended.map((q) =>
        '<a class="item-row" href="#/quest/' + q.id + '" style="text-decoration:none;color:inherit">' +
        '<div class="item-main"><div class="item-title">' + esc(q.title) + "</div>" +
        '<div class="item-sub">' + QUEST_TYPE_LABEL[q.type] + " · " + DIFF_LABEL[q.difficulty] + " · โดย " + esc(q.creator_name) + "</div></div>" +
        '<div class="item-side"><span class="exp-chip">+' + q.exp_reward + " EXP</span></div></a>"
      ).join("")
      : '<div class="empty">รับเควสครบแล้ว เก่งมาก! ลองสร้างเควสของตัวเองดูสิ</div>') +
    "</div></div></div>" +
    '<div class="grid-2" style="margin-top:18px">' +
    '<div class="panel"><div class="panel-title">เควสของฉันตอนนี้</div><div class="item-rows">' +
    (active.length
      ? active.map((q) =>
        '<a class="item-row" href="#/quest/' + q.id + '" style="text-decoration:none;color:inherit">' +
        '<div class="item-main"><div class="item-title">' + esc(q.title) + "</div>" +
        '<div class="item-sub">' + attemptBadge(q.my_attempt.status) + "</div></div></a>"
      ).join("")
      : '<div class="empty">ยังไม่มีเควสที่กำลังทำ — รับเควสแรกเลย!</div>') +
    "</div></div>" +
    '<div class="panel"><div class="panel-title">ความสำเร็จล่าสุด <a class="small" href="#/achievements" style="color:#67e8f9">ดูทั้งหมด</a></div>' +
    '<div class="item-rows">' +
    (earned.length
      ? earned.slice(-3).reverse().map((a) =>
        '<div class="item-row"><div class="item-main"><div class="item-title">🏆 ' + esc(a.name) + "</div>" +
        '<div class="item-sub">' + esc(a.description) + "</div></div></div>"
      ).join("")
      : '<div class="empty">ยังไม่มีความสำเร็จ ทำเควสแรกให้ผ่านสิ!</div>') +
    "</div></div></div>" +
    '<div class="panel" style="margin-top:18px"><div class="panel-title">ทางลัดสู่ทุกระบบ</div><div class="quick-grid">' +
    quickLinks.map((q) =>
      '<a class="quick-link" href="' + q[0] + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + q[2] + "</svg>" + q[1] + "</a>"
    ).join("") +
    "</div></div>";
};

const questFilter = { type: null, mine: false };

ROUTES.quests = async (el) => {
  document.title = "ศูนย์เควส — LEVEL UP";
  const params = new URLSearchParams();
  if (questFilter.type) params.set("type", questFilter.type);
  if (questFilter.mine) params.set("filter", "created");
  const quests = await api("/quests" + (params.toString() ? "?" + params.toString() : ""));
  const chips = ['<button class="chip' + (!questFilter.type && !questFilter.mine ? " active" : "") + '" data-t="">ทั้งหมด</button>']
    .concat(Object.keys(QUEST_TYPE_LABEL).map((t) =>
      '<button class="chip' + (questFilter.type === t ? " active" : "") + '" data-t="' + t + '">' + QUEST_TYPE_LABEL[t] + "</button>"))
    .concat(['<button class="chip' + (questFilter.mine ? " active" : "") + '" data-mine="1">เควสที่ฉันสร้าง</button>']);
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">ศูนย์เควส</h1>' +
    '<p class="page-sub">6 ประเภทเควส เลือกทำตามเป้าหมาย สะสม EXP เพื่อเลเวลอัป</p></div>' +
    '<div class="page-actions"><a class="btn btn-primary" href="#/quest-create">+ สร้างเควสใหม่</a></div></div>' +
    '<div class="chip-row" id="questChips">' + chips.join("") + "</div>" +
    '<div class="item-rows">' +
    (quests.length
      ? quests.map((q) =>
        '<a class="item-row" href="#/quest/' + q.id + '" style="text-decoration:none;color:inherit">' +
        '<div class="item-main"><div class="item-title">' + esc(q.title) + "</div>" +
        '<div class="item-sub">' + QUEST_TYPE_LABEL[q.type] + " · " + DIFF_LABEL[q.difficulty] + " · " + VERIFY_LABEL[q.verification] +
        " · โดย " + esc(q.creator_name) + "</div>" +
        '<div style="margin-top:8px">' + questChips(q) + "</div></div>" +
        '<div class="item-side">' + (q.my_attempt ? attemptBadge(q.my_attempt.status) + "<br>" : "") +
        '<span class="badge b-' + esc(q.difficulty) + '">' + DIFF_LABEL[q.difficulty] + "</span></div></a>"
      ).join("")
      : '<div class="empty">ไม่พบเควสในหมวดนี้</div>') +
    "</div>";
  el.querySelectorAll("#questChips .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      if (chip.dataset.mine) {
        questFilter.mine = !questFilter.mine;
        if (questFilter.mine) questFilter.type = null;
      } else {
        questFilter.type = chip.dataset.t || null;
        if (questFilter.type) questFilter.mine = false;
      }
      ROUTES.quests(el);
    });
  });
};

ROUTES.quest = async (el, id) => {
  const data = await api("/quests/" + id);
  const q = data.quest;
  document.title = q.title + " — LEVEL UP";
  const a = data.my_attempt;
  const verifyHint = {
    self: "เควสง่าย กดยืนยันด้วยตัวเองได้เลย ไม่ต้องมีหลักฐาน",
    evidence: "เควสกลาง ต้องเขียนหลักฐาน แล้วรอผู้สร้างเควสหรือแอดมินตรวจสอบ",
    ai: "เควสยาก AI จะตรวจทันทีที่ส่ง เขียนหลักฐานให้ละเอียด มีตัวเลข อย่างน้อย 80 ตัวอักษร",
  }[q.verification];
  let mySection = "";
  if (!a || a.status === "rejected") {
    mySection =
      (a && a.status === "rejected"
        ? '<div class="ai-note" style="margin-bottom:14px;border-color:rgba(252,165,165,.45);background:rgba(252,165,165,.05)"><b>ครั้งก่อนไม่ผ่าน:</b> ' + esc(a.note) + "</div>"
        : "") +
      '<button class="btn btn-primary" id="joinBtn">รับเควสนี้</button>';
  } else if (a.status === "in_progress") {
    mySection =
      '<div class="field"><label>หลักฐานการทำเควส</label><textarea id="evidence" placeholder="เล่าว่าคุณทำอะไร ใช้เวลาเท่าไหร่ ได้อะไรกลับมา (ถ้าเควสยืนยันตัวเองใส่คร่าว ๆ ก็ได้)"></textarea></div>' +
      '<div class="inline-actions"><button class="btn btn-primary" id="submitBtn">ส่งผลงาน</button>' +
      '<button class="btn btn-ghost" id="abandonBtn">ยกเลิกเควส</button></div>';
  } else if (a.status === "submitted") {
    mySection = '<div class="ai-note"><b>สถานะ: รอตรวจ</b><br>' + esc(a.note) + "<br>ส่งแล้วเมื่อ " + fmtDT(a.submitted_at) + "</div>";
  } else {
    mySection = '<div class="ai-note" style="border-color:rgba(134,239,172,.45);background:rgba(134,239,172,.05)"><b>ผ่านแล้ว! +' + q.exp_reward + " EXP</b><br>" + esc(a.note) + "<br>ตัดสินเมื่อ " + fmtDT(a.decided_at) + "</div>";
  }
  const pendingSection = data.is_owner && data.pending.length
    ? '<div class="panel"><div class="panel-title">รอตรวจ ' + data.pending.length + " รายการ</div><div class='item-rows'>" +
      data.pending.map((p) =>
        '<div class="item-row" style="align-items:flex-start"><div class="item-main">' +
        '<div class="item-title">' + esc(p.display_name) + ' <small class="muted">@' + esc(p.username) + "</small></div>" +
        '<div class="evidence-box" style="margin-top:8px">' + esc(p.evidence || "-") + "</div>" +
        '<div class="field" style="margin:10px 0 0"><input type="text" placeholder="โน้ตการตรวจ (ไม่บังคับ)" data-note="' + p.id + '"></div>' +
        '<div class="inline-actions" style="margin-top:10px">' +
        '<button class="btn btn-primary btn-sm" data-approve="' + p.id + '">อนุมัติ (+' + q.exp_reward + " EXP)</button>" +
        '<button class="btn btn-ghost btn-sm" data-reject="' + p.id + '">ปฏิเสธ</button></div>' +
        "</div></div>"
      ).join("") + "</div></div>"
    : "";
  el.innerHTML =
    '<div class="page-head"><div><a class="small" href="#/quests" style="color:#67e8f9;text-decoration:none">← กลับศูนย์เควส</a>' +
    '<h1 class="page-title" style="margin-top:6px">' + esc(q.title) + "</h1></div></div>" +
    '<div class="grid-2"><div class="panel">' +
    '<div style="margin-bottom:14px">' + questChips(q) + "</div>" +
    '<p style="line-height:1.8">' + esc(q.description || "ไม่มีรายละเอียดเพิ่มเติม") + "</p>" +
    '<hr class="divider"><div class="kv"><span>ประเภท</span><b>' + QUEST_TYPE_LABEL[q.type] + "</b></div>" +
    '<div class="kv"><span>การยืนยัน</span><b>' + VERIFY_LABEL[q.verification] + "</b></div>" +
    '<div class="kv"><span>ช่วงอายุ</span><b>' + (q.min_age || q.max_age < 120 ? q.min_age + " - " + (q.max_age >= 120 ? "ไม่จำกัด" : q.max_age) + " ปี" : "ทุกช่วงวัย") + "</b></div>" +
    '<div class="kv"><span>สร้างโดย</span><b>' + esc(data.creator_name) + "</b></div>" +
    '<div class="kv"><span>สร้างเมื่อ</span><b>' + fmtDT(q.created_at) + "</b></div>" +
    '<div class="ai-note" style="margin-top:16px">' + verifyHint + "</div></div>" +
    '<div class="panel"><div class="panel-title">เควสของฉัน</div>' +
    (a ? '<div style="margin-bottom:14px">' + attemptBadge(a.status) + "</div>" : '<p class="hint" style="margin-bottom:14px">ยังไม่ได้รับเควสนี้</p>') +
    mySection + "</div></div>" + pendingSection;
  const joinBtn = el.querySelector("#joinBtn");
  if (joinBtn) {
    joinBtn.addEventListener("click", async () => {
      try {
        await api("/quests/" + id + "/join", { method: "POST" });
        toast("รับเควสแล้ว ลงมือทำได้เลย!");
        ROUTES.quest(el, id);
      } catch (err) { toast(err.message, true); }
    });
  }
  const submitBtn = el.querySelector("#submitBtn");
  if (submitBtn) {
    submitBtn.addEventListener("click", async () => {
      try {
        const r = await api("/quests/" + id + "/submit", {
          method: "POST",
          body: { evidence: el.querySelector("#evidence").value },
        });
        if (r.attempt.status === "approved") {
          let msg = "ผ่านแล้ว! +" + r.exp_gained + " EXP";
          if (r.exp_result && r.exp_result.gained_levels > 0) msg += " · เลเวลอัปเป็น " + r.exp_result.level + "!";
          toast(msg);
        } else if (r.attempt.status === "rejected") {
          toast("AI ปฏิเสธ: " + r.attempt.note, true);
        } else {
          toast("ส่งหลักฐานแล้ว รอผู้สร้างเควสตรวจ");
        }
        await refreshMe();
        updateNav();
        ROUTES.quest(el, id);
      } catch (err) { toast(err.message, true); }
    });
  }
  const abandonBtn = el.querySelector("#abandonBtn");
  if (abandonBtn) {
    abandonBtn.addEventListener("click", async () => {
      try {
        await api("/quests/" + id + "/abandon", { method: "POST" });
        toast("ยกเลิกเควสแล้ว");
        ROUTES.quest(el, id);
      } catch (err) { toast(err.message, true); }
    });
  }
  el.querySelectorAll("[data-approve],[data-reject]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const approve = !!btn.dataset.approve;
      const attemptId = btn.dataset.approve || btn.dataset.reject;
      const noteInput = el.querySelector('[data-note="' + attemptId + '"]');
      try {
        await api("/attempts/" + attemptId + "/decision", {
          method: "POST",
          body: { approve, note: noteInput ? noteInput.value : "" },
        });
        toast(approve ? "อนุมัติแล้ว ผู้ทำเควสได้ EXP" : "ปฏิเสธแล้ว");
        ROUTES.quest(el, id);
      } catch (err) { toast(err.message, true); }
    });
  });
};

ROUTES["quest-create"] = async (el) => {
  document.title = "สร้างเควส — LEVEL UP";
  const diffInfo = {
    easy: "ง่าย · ได้ 50 EXP · ผู้ทำยืนยันด้วยตนเอง",
    medium: "กลาง · ได้ 100 EXP · ต้องส่งหลักฐานให้คุณหรือแอดมินตรวจ",
    hard: "ยาก · ได้ 200 EXP · AI ตรวจหลักฐานให้อัตโนมัติ",
  };
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">สร้างเควสใหม่</h1>' +
    '<p class="page-sub">เควสของชุมชน ทุกคนในวัยที่กำหนดจะมองเห็นและรับทำได้</p></div></div>' +
    '<div class="panel" style="max-width:640px">' +
    '<form id="qcForm">' +
    '<div class="field"><label>ชื่อเควส</label><input type="text" id="title" maxlength="120" placeholder="เช่น อ่านหนังสือ 30 นาที" required></div>' +
    '<div class="field"><label>รายละเอียด (บอกว่าต้องทำอะไร อย่างไร)</label><textarea id="description" placeholder="อธิบายขั้นตอนและเกณฑ์ผ่านให้ผู้ทำเข้าใจ"></textarea></div>' +
    '<div class="grid-2"><div class="field"><label>ประเภทเควส</label><select id="type">' +
    Object.keys(QUEST_TYPE_LABEL).map((t) => '<option value="' + t + '">' + QUEST_TYPE_LABEL[t] + "</option>").join("") +
    "</select></div>" +
    '<div class="field"><label>ระดับความยาก (กำหนด EXP และวิธียืนยันอัตโนมัติ)</label><select id="difficulty">' +
    Object.keys(DIFF_LABEL).map((d) => '<option value="' + d + '">' + DIFF_LABEL[d] + "</option>").join("") +
    '</select><p class="hint" id="diffHint" style="margin-top:6px">' + diffInfo.easy + "</p></div></div>" +
    '<div class="grid-2"><div class="field"><label>อายุขั้นต่ำ (ไม่กรอก = 0)</label><input type="number" id="min_age" min="0" max="100" placeholder="0"></div>' +
    '<div class="field"><label>อายุสูงสุด (ไม่กรอก = ไม่จำกัด)</label><input type="number" id="max_age" min="0" max="120" placeholder="120"></div></div>' +
    '<button class="btn btn-primary btn-lg">เผยแพร่เควส</button></form></div>';
  el.querySelector("#difficulty").addEventListener("change", (e) => {
    el.querySelector("#diffHint").textContent = diffInfo[e.target.value];
  });
  el.querySelector("#qcForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const quest = await api("/quests", {
        method: "POST",
        body: {
          title: el.querySelector("#title").value.trim(),
          description: el.querySelector("#description").value.trim(),
          type: el.querySelector("#type").value,
          difficulty: el.querySelector("#difficulty").value,
          min_age: el.querySelector("#min_age").value || 0,
          max_age: el.querySelector("#max_age").value || 120,
        },
      });
      toast("เผยแพร่เควสแล้ว!");
      go("#/quest/" + quest.id);
    } catch (err) { toast(err.message, true); }
  });
};

ROUTES.skills = async (el) => {
  document.title = "ต้นไม้สกิล — LEVEL UP";
  await refreshMe();
  const data = await api("/skills");
  const u = me.user;
  const unlockedSet = new Set(data.skills.filter((s) => s.unlocked).map((s) => s.id));
  const byCat = {};
  for (const s of data.skills) {
    if (!byCat[s.category]) byCat[s.category] = [];
    byCat[s.category].push(s);
  }
  const cols = Object.keys(byCat).map((cat) => {
    const nodes = byCat[cat].sort((x, y) => x.tier - y.tier).map((s) => {
      let cls = "node-locked";
      let action = "";
      let note = "";
      if (s.unlocked) {
        cls = "node-unlocked";
        note = '<small style="color:#86efac">✓ ปลดล็อกแล้ว</small>';
      } else {
        let can = true;
        if (u.level < s.req_level) { can = false; note = "ต้องเลเวล " + s.req_level; }
        else if (s.parent_id && !unlockedSet.has(s.parent_id)) { can = false; note = "ต้องปลดล็อกสกิลด้านบนก่อน"; }
        else if (u.skill_points < 1) { can = false; note = "แต้มสกิลไม่พอ (อัปเลเวลเพื่อรับเพิ่ม)"; }
        if (can) {
          cls = "node-available";
          action = '<button class="btn btn-primary btn-sm node-btn" data-unlock="' + s.id + '">ปลดล็อก (ใช้ 1 แต้ม)</button>';
          note = "พร้อมปลดล็อก";
        }
      }
      return '<div class="node ' + cls + '"><b>' + esc(s.name) + "</b><small>" + esc(s.description) + "</small>" +
        '<small class="muted">' + (note || "Tier " + s.tier) + "</small>" + action + "</div>";
    }).join("");
    return '<div class="skill-col"><h4>' + SKILL_CATEGORY_LABEL[cat] + "</h4>" + nodes + "</div>";
  }).join("");
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">ต้นไม้สกิล</h1>' +
    '<p class="page-sub">7 สายสกิล 21 สกิล ปลดล็อกทีละขั้นด้วยแต้มสกิลที่ได้จากการอัปเลเวล</p></div>' +
    '<div class="page-actions"><span class="badge b-evidence" style="font-size:.9rem;padding:8px 18px">แต้มสกิล: ' + u.skill_points + " · เลเวล " + u.level + "</span></div></div>" +
    '<div class="skill-cols">' + cols + "</div>";
  el.querySelectorAll("[data-unlock]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await api("/skills/" + btn.dataset.unlock + "/unlock", { method: "POST" });
        toast("ปลดล็อกสกิลสำเร็จ!");
        await refreshMe();
        updateNav();
        ROUTES.skills(el);
      } catch (err) { toast(err.message, true); }
    });
  });
};

ROUTES.profile = async (el) => {
  document.title = "โปรไฟล์ — LEVEL UP";
  await refreshMe();
  const u = me.user;
  const [skills, achievements] = await Promise.all([api("/skills"), api("/achievements")]);
  const mySkills = skills.skills.filter((s) => s.unlocked);
  const earned = achievements.filter((a) => a.earned_at);
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">โปรไฟล์ตัวละคร</h1>' +
    '<p class="page-sub">สิ่งที่คุณสร้างขึ้นในการผจญภัยครั้งนี้</p></div>' +
    '<div class="page-actions"><a class="btn btn-ghost" href="#/settings">แก้ไขข้อมูล</a></div></div>' +
    '<div class="grid-2"><div class="panel">' +
    '<div class="pc-head">' + avatarHtml(u.display_name) +
    '<div><div style="font-weight:700;font-size:1.1rem">' + esc(u.display_name) + "</div>" +
    '<div class="item-sub">@' + esc(u.username) + (u.role === "admin" ? " · แอดมิน" : "") + "</div>" +
    '<div class="item-sub">ร่วมผจญภัยเมื่อ ' + fmtDT(u.created_at) + "</div></div>" +
    '<div class="pc-level"><small>LV</small><b>' + u.level + "</b></div></div>" +
    expBarHtml(u.exp, me.next_level_exp) +
    (u.bio ? '<p class="small muted" style="margin-top:12px">' + esc(u.bio) + "</p>" : "") +
    '<hr class="divider"><div class="grid-2">' +
    '<div class="stat-mini"><span>เหรียญ LU</span><b>' + fmtN(u.coins) + "</b></div>" +
    '<div class="stat-mini"><span>แต้มสกิล</span><b>' + u.skill_points + "</b></div>" +
    '<div class="stat-mini"><span>สกิลที่ปลดล็อก</span><b>' + mySkills.length + "/21</b></div>" +
    '<div class="stat-mini"><span>อันดับทั่วโลก</span><b>#' + me.global_rank + "</b></div></div>" +
    '<hr class="divider"><div class="kv"><span>ยศทั่วโลก</span><b>อันดับ ' + me.global_rank + "</b></div>" +
    '<div class="kv"><span>ยศสกิล / ความสำเร็จ / ยศชุมชน</span><b><a href="#/leaderboard" style="color:#67e8f9">ดูกระดานผู้นำ</a></b></div></div>' +
    '<div><div class="panel"><div class="panel-title">สกิลของฉัน (' + mySkills.length + ")</div><div class='chip-row'>" +
    (mySkills.length
      ? mySkills.map((s) => '<span class="chip active" style="cursor:default">' + esc(s.name) + "</span>").join("")
      : '<div class="empty">ยังไม่มีสกิล ไปปลดล็อกที่ต้นไม้สกิลกัน!</div>') +
    '</div><a class="btn btn-ghost btn-sm" href="#/skills">ไปต้นไม้สกิล</a></div>' +
    '<div class="panel"><div class="panel-title">ความสำเร็จ (' + earned.length + "/" + achievements.length + ")</div><div class='ach-grid'>" +
    (earned.length
      ? earned.map((a) => '<div class="ach-card earned"><b>🏆 ' + esc(a.name) + "</b><small>" + esc(a.description) + "</small></div>").join("")
      : '<div class="empty">ยังไม่มีความสำเร็จ</div>') +
    '</div><a class="btn btn-ghost btn-sm" href="#/achievements" style="margin-top:12px">ดูทั้งหมด</a></div></div></div>';
};

ROUTES.companion = async (el) => {
  document.title = "Nova AI คอมพาเนียน — LEVEL UP";
  const history = await api("/companion");
  const quickQs = ["แนะนำเควสหน่อย", "สกิลไหนปลดล็อกได้บ้าง", "ทำยังไงให้มีเหรียญ", "อยากขายคอร์สต้องทำยังไง", "กติกาการยืนยันเควส"];
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">Nova · AI คอมพาเนียน</h1>' +
    '<p class="page-sub">เพื่อนคู่ใจตลอด 24 ชั่วโมง ถามได้ทุกเรื่องในโลก LEVEL UP</p></div></div>' +
    '<div class="grid-2"><div class="panel">' +
    '<div class="chat-box" id="chatBox">' +
    (history.length
      ? history.map((m) =>
        '<div class="msg ' + (m.sender === "user" ? "msg-user" : "msg-nova") + '">' +
        (m.sender === "nova" ? '<span class="agent-tag">' + (AGENT_LABEL[m.agent] || "Nova") + "</span>" : "") +
        esc(m.content) + "</div>"
      ).join("")
      : '<div class="msg msg-nova"><span class="agent-tag">Companion Agent</span>สวัสดี ฉันคือ Nova พิมพ์ถามอะไรก็ได้ หรือกดคำถามด้านล่างเลย</div>') +
    "</div>" +
    '<div class="chip-row">' + quickQs.map((q) => '<button class="chip" data-q="' + esc(q) + '">' + esc(q) + "</button>").join("") + "</div>" +
    '<div class="chat-input-row"><input type="text" id="chatInput" placeholder="พิมพ์ข้อความถึง Nova..." maxlength="500">' +
    '<button class="btn btn-primary" id="chatSend">ส่ง</button></div></div>' +
    '<div class="panel"><div class="panel-title">เอเจนต์เบื้องหลัง 9 ตัว</div>' +
    '<p class="small muted" style="margin-bottom:12px">ข้อความของคุณจะถูกส่งให้เอเจนต์ผู้เชี่ยวชาญ แต่ละตัวดูแลคนละหน้าที่ โดยแชร์ข้อมูลผู้ใช้ผ่านระบบกลางที่มีแอดมินคอยกำกับ</p>' +
    '<div class="chip-row">' + Object.values(AGENT_LABEL).map((a) => '<span class="chip" style="cursor:default">' + a + "</span>").join("") + "</div>" +
    '<hr class="divider"><div class="ai-note"><b>หมายเหตุ:</b> AI ทั้งหมดเป็นระบบจำลองที่ทำงานด้วยกติกาภายในแพลตฟอร์ม ไม่ได้เรียกใช้บริการภายนอก</div></div></div>';
  const box = el.querySelector("#chatBox");
  box.scrollTop = box.scrollHeight;
  async function send(text) {
    if (!text.trim()) return;
    box.insertAdjacentHTML("beforeend", '<div class="msg msg-user">' + esc(text) + "</div>");
    box.scrollTop = box.scrollHeight;
    el.querySelector("#chatInput").value = "";
    try {
      const r = await api("/companion", { method: "POST", body: { message: text } });
      box.insertAdjacentHTML(
        "beforeend",
        '<div class="msg msg-nova"><span class="agent-tag">' + (AGENT_LABEL[r.agent] || "Nova") + "</span>" + esc(r.content) + "</div>"
      );
      box.scrollTop = box.scrollHeight;
    } catch (err) {
      toast(err.message, true);
    }
  }
  el.querySelector("#chatSend").addEventListener("click", () => send(el.querySelector("#chatInput").value));
  el.querySelector("#chatInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") send(el.querySelector("#chatInput").value);
  });
  el.querySelectorAll("[data-q]").forEach((chip) => {
    chip.addEventListener("click", () => send(chip.dataset.q));
  });
};

ROUTES.world = async (el) => {
  document.title = "My World — LEVEL UP";
  await refreshMe();
  const u = me.user;
  const [skills, achievements] = await Promise.all([api("/skills"), api("/achievements")]);
  const mySkills = skills.skills.filter((s) => s.unlocked);
  const earned = achievements.filter((a) => a.earned_at);
  const days = Math.max(0, Math.floor((Date.now() - new Date(u.created_at.replace(" ", "T") + "Z").getTime()) / 86400000));
  const themes = [
    ["nebula", "Nebula", "ม่วง-น้ำเงิน-ฟ้า คลาสสิก"],
    ["aurora", "Aurora", "เขียว-ฟ้าแสงเหนือ"],
    ["sunset", "Sunset", "ชมพู-ส้มยามอาทิตย์ตก"],
    ["ocean", "Ocean", "น้ำเงิน-ฟ้ามหาสมุทร"],
  ];
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">My World</h1>' +
    '<p class="page-sub">โลกดิจิทัลส่วนตัวที่สะท้อนการเติบโตของคุณ</p></div></div>' +
    '<div class="grid-2"><div class="panel" style="text-align:center">' +
    '<div style="font-size:3.4rem;font-weight:800;background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent;line-height:1.2">LV ' + u.level + "</div>" +
    expBarHtml(u.exp, me.next_level_exp) +
    '<p class="muted small" style="margin-top:12px">นักผจญภัยด่านที่ ' + days + " · สกิล " + mySkills.length + "/21 · ความสำเร็จ " + earned.length + "/" + achievements.length + "</p>" +
    '<hr class="divider"><div class="quick-grid">' +
    '<div class="stat-mini"><span>เหรียญ</span><b>' + fmtN(u.coins) + "</b></div>" +
    '<div class="stat-mini"><span>อันดับ</span><b>#' + me.global_rank + "</b></div>" +
    '<div class="stat-mini"><span>เพื่อน</span><b>' + me.friends + "</b></div></div></div>" +
    '<div class="panel"><div class="panel-title">ธีมของโลก (เปลี่ยนสีทั้งเว็บได้)</div>' +
    '<div class="theme-cards">' +
    themes.map((t) =>
      '<button class="theme-card' + (u.world_theme === t[0] ? " active" : "") + '" data-theme="' + t[0] + '">' +
      '<span class="theme-swatch sw-' + t[0] + '"></span><b>' + t[1] + "</b><br><small class='muted'>" + t[2] + "</small></button>"
    ).join("") + "</div></div></div>" +
    '<div class="panel" style="margin-top:18px"><div class="panel-title">หอเกียรติยศของฉัน</div>' +
    (earned.length
      ? '<div class="ach-grid">' + earned.map((a) =>
        '<div class="ach-card earned"><b>🏆 ' + esc(a.name) + "</b><small>" + esc(a.description) + "</small>" +
        '<div class="ach-when">ได้รับเมื่อ ' + fmtDT(a.earned_at) + "</div></div>"
      ).join("") + "</div>"
      : '<div class="empty">ยังไม่มีความสำเร็จ หอเกียรติยศกำลังรอผลงานชิ้นแรกของคุณ</div>') + "</div>" +
    (mySkills.length
      ? '<div class="panel"><div class="panel-title">กลุ่มดาวแห่งสกิล</div><div class="chip-row">' +
        mySkills.map((s) => '<span class="chip active" style="cursor:default">' + esc(s.name) + "</span>").join("") + "</div></div>"
      : "");
  el.querySelectorAll(".theme-card").forEach((card) => {
    card.addEventListener("click", async () => {
      try {
        await api("/me", { method: "PUT", body: { world_theme: card.dataset.theme } });
        await refreshMe();
        toast("เปลี่ยนธีมโลกเป็น " + card.dataset.theme + " แล้ว");
        ROUTES.world(el);
      } catch (err) { toast(err.message, true); }
    });
  });
};

let communityTab = "feed";
let openCommentsPost = null;

ROUTES.community = async (el) => {
  document.title = "ชุมชน — LEVEL UP";
  const tabs = [["feed", "ฟีดโพสต์"], ["friends", "เพื่อน"], ["groups", "กลุ่ม"]];
  let body = "";
  if (communityTab === "feed") {
    const posts = await api("/posts");
    body =
      '<div class="panel" style="margin-bottom:18px"><div class="field" style="margin-bottom:12px">' +
      '<textarea id="postContent" placeholder="แชร์ความก้าวหน้า เควสที่ผ่าน หรือชวนเพื่อนไปผจญภัย..." maxlength="500"></textarea></div>' +
      '<button class="btn btn-primary" id="postBtn">โพสต์</button></div>' +
      '<div class="item-rows">' +
      (posts.length
        ? posts.map((p) =>
          '<div class="post-card" data-post="' + p.id + '"><div class="post-head">' + avatarHtml(p.display_name) +
          "<div><b>" + esc(p.display_name) + "</b><br><small>LV " + p.level + " · " + fmtDT(p.created_at) + "</small></div></div>" +
          '<div class="post-body">' + esc(p.content) + "</div>" +
          '<div class="post-actions">' +
          '<button class="pa-btn' + (p.liked_by_me ? " liked" : "") + '" data-like="' + p.id + '">❤ ' + p.likes + "</button>" +
          '<button class="pa-btn" data-comment="' + p.id + '">💬 ' + p.comments + "</button></div>" +
          '<div class="comments-zone" id="cz-' + p.id + '" hidden><div class="comment-list" id="cl-' + p.id + '"></div>' +
          '<div class="chat-input-row" style="margin-top:10px"><input type="text" id="ci-' + p.id + '" placeholder="เขียนคอมเมนต์..." maxlength="300">' +
          '<button class="btn btn-primary btn-sm" data-csend="' + p.id + '">ส่ง</button></div></div></div>'
        ).join("")
        : '<div class="empty">ยังไม่มีโพสต์ เป็นคนแรกที่แชร์เรื่องราวสิ</div>') +
      "</div>";
  } else if (communityTab === "friends") {
    const friends = await api("/friends");
    const userRow = (u, extra) =>
      '<div class="item-row">' + avatarHtml(u.display_name) +
      '<div class="item-main"><div class="item-title">' + esc(u.display_name) + "</div>" +
      '<div class="item-sub">@' + esc(u.username) + " · LV " + u.level + "</div></div>" +
      '<div class="item-side">' + extra + "</div></div>";
    body =
      '<div class="panel" style="margin-bottom:18px"><div class="panel-title">ค้นหานักผจญภัย</div>' +
      '<div class="chat-input-row"><input type="text" id="userSearch" placeholder="พิมพ์ชื่อผู้ใช้...">' +
      '<button class="btn btn-primary" id="searchBtn">ค้นหา</button></div><div class="item-rows" id="searchResult" style="margin-top:14px"></div></div>' +
      (friends.incoming.length
        ? '<div class="panel" style="margin-bottom:18px"><div class="panel-title">คำขอเป็นเพื่อน (' + friends.incoming.length + ")</div><div class='item-rows'>" +
          friends.incoming.map((u) => userRow(u, '<button class="btn btn-primary btn-sm" data-accept="' + u.id + '">ตอบรับ</button>')).join("") + "</div></div>"
        : "") +
      (friends.outgoing.length
        ? '<div class="panel" style="margin-bottom:18px"><div class="panel-title">คำขอที่ส่งไปแล้ว</div><div class="item-rows">' +
          friends.outgoing.map((u) => userRow(u, '<span class="badge s-submitted">รอตอบรับ</span>')).join("") + "</div></div>"
        : "") +
      '<div class="panel"><div class="panel-title">เพื่อนของฉัน (' + friends.friends.length + ")</div><div class='item-rows'>" +
      (friends.friends.length
        ? friends.friends.map((u) => userRow(u, '<button class="btn btn-ghost btn-sm" data-unfriend="' + u.id + '">เลิกเป็นเพื่อน</button>')).join("")
        : '<div class="empty">ยังไม่มีเพื่อน ลองค้นหาแล้วส่งคำขอดูสิ</div>') + "</div></div>";
  } else {
    const groups = await api("/groups");
    body =
      '<div class="panel" style="margin-bottom:18px"><div class="panel-title">ตั้งกลุ่มใหม่</div>' +
      '<div class="field"><label>ชื่อกลุ่ม</label><input type="text" id="groupName" maxlength="60"></div>' +
      '<div class="field"><label>คำอธิบาย</label><input type="text" id="groupDesc" maxlength="300"></div>' +
      '<button class="btn btn-primary" id="createGroupBtn">สร้างกลุ่ม</button></div>' +
      '<div class="item-rows">' +
      groups.map((g) =>
        '<div class="item-row"><div class="item-main"><div class="item-title">' + esc(g.name) + "</div>" +
        '<div class="item-sub">' + esc(g.description) + " · สมาชิก " + g.members + " คน · โดย " + esc(g.creator_name || "-") + "</div></div>" +
        '<div class="item-side"><button class="btn ' + (g.joined_by_me ? "btn-ghost" : "btn-primary") + ' btn-sm" data-gjoin="' + g.id + '">' +
        (g.joined_by_me ? "ออกจากกลุ่ม" : "เข้าร่วม") + "</button></div></div>"
      ).join("") + "</div>";
  }
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">ชุมชนนักผจญภัย</h1>' +
    '<p class="page-sub">โพสต์ เพื่อน กลุ่ม และกิจกรรมร่วมกัน การมีส่วนร่วมช่วยเพิ่มยศชุมชน</p></div></div>' +
    '<div class="tab-bar">' + tabs.map((t) =>
      '<button class="tab' + (communityTab === t[0] ? " active" : "") + '" data-tab="' + t[0] + '">' + t[1] + "</button>"
    ).join("") + "</div>" + body;
  el.querySelectorAll("[data-tab]").forEach((tab) => {
    tab.addEventListener("click", () => { communityTab = tab.dataset.tab; openCommentsPost = null; ROUTES.community(el); });
  });
  const postBtn = el.querySelector("#postBtn");
  if (postBtn) {
    postBtn.addEventListener("click", async () => {
      try {
        await api("/posts", { method: "POST", body: { content: el.querySelector("#postContent").value.trim() } });
        toast("โพสต์แล้ว!");
        ROUTES.community(el);
      } catch (err) { toast(err.message, true); }
    });
  }
  el.querySelectorAll("[data-like]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try { await api("/posts/" + btn.dataset.like + "/like", { method: "POST" }); ROUTES.community(el); }
      catch (err) { toast(err.message, true); }
    });
  });
  el.querySelectorAll("[data-comment]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const pid = btn.dataset.comment;
      const zone = el.querySelector("#cz-" + pid);
      if (!zone.hidden) { zone.hidden = true; return; }
      zone.hidden = false;
      const comments = await api("/posts/" + pid + "/comments");
      const list = el.querySelector("#cl-" + pid);
      list.innerHTML = comments.length
        ? comments.map((c) => '<div class="comment"><b>' + esc(c.display_name) + "</b><br>" + esc(c.content) + "</div>").join("")
        : '<div class="comment muted">ยังไม่มีคอมเมนต์</div>';
    });
  });
  el.querySelectorAll("[data-csend]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const pid = btn.dataset.csend;
      const input = el.querySelector("#ci-" + pid);
      if (!input.value.trim()) return;
      try {
        await api("/posts/" + pid + "/comments", { method: "POST", body: { content: input.value.trim() } });
        input.value = "";
        btn.closest(".comments-zone").hidden = true;
        ROUTES.community(el);
      } catch (err) { toast(err.message, true); }
    });
  });
  const searchBtn = el.querySelector("#searchBtn");
  if (searchBtn) {
    const doSearch = async () => {
      const q = el.querySelector("#userSearch").value.trim();
      const box = el.querySelector("#searchResult");
      if (!q) { box.innerHTML = ""; return; }
      const users = await api("/users/search?q=" + encodeURIComponent(q));
      box.innerHTML = users.length
        ? users.map((u) => {
          let action = "";
          if (u.relation === "none") action = '<button class="btn btn-primary btn-sm" data-addfriend="' + u.id + '">เพิ่มเพื่อน</button>';
          else if (u.relation === "in_pending") action = '<button class="btn btn-primary btn-sm" data-accept="' + u.id + '">ตอบรับ</button>';
          else if (u.relation === "out_pending") action = '<span class="badge s-submitted">รอตอบรับ</span>';
          else action = '<span class="badge s-approved">เป็นเพื่อนแล้ว</span>';
          return '<div class="item-row">' + avatarHtml(u.display_name) +
            '<div class="item-main"><div class="item-title">' + esc(u.display_name) + "</div>" +
            '<div class="item-sub">@' + esc(u.username) + " · LV " + u.level + "</div></div>" +
            '<div class="item-side">' + action + "</div></div>";
        }).join("")
        : '<div class="empty">ไม่พบผู้ใช้ชื่อนี้</div>';
      el.querySelectorAll("[data-addfriend]").forEach((b) => {
        b.addEventListener("click", async () => {
          try {
            const r = await api("/friends/" + b.dataset.addfriend, { method: "POST" });
            toast(r.status === "accepted" ? "กลายเป็นเพื่อนกันแล้ว!" : "ส่งคำขอเป็นเพื่อนแล้ว");
            ROUTES.community(el);
          } catch (err) { toast(err.message, true); }
        });
      });
    };
    searchBtn.addEventListener("click", doSearch);
    el.querySelector("#userSearch").addEventListener("keydown", (e) => { if (e.key === "Enter") doSearch(); });
  }
  el.querySelectorAll("[data-accept]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await api("/friends/" + btn.dataset.accept + "/accept", { method: "POST" });
        toast("ตอบรับเป็นเพื่อนแล้ว!");
        ROUTES.community(el);
      } catch (err) { toast(err.message, true); }
    });
  });
  el.querySelectorAll("[data-unfriend]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await api("/friends/" + btn.dataset.unfriend + "/remove", { method: "POST" });
        toast("เลิกเป็นเพื่อนแล้ว");
        ROUTES.community(el);
      } catch (err) { toast(err.message, true); }
    });
  });
  const createGroupBtn = el.querySelector("#createGroupBtn");
  if (createGroupBtn) {
    createGroupBtn.addEventListener("click", async () => {
      try {
        await api("/groups", {
          method: "POST",
          body: { name: el.querySelector("#groupName").value.trim(), description: el.querySelector("#groupDesc").value.trim() },
        });
        toast("สร้างกลุ่มแล้ว!");
        ROUTES.community(el);
      } catch (err) { toast(err.message, true); }
    });
  }
  el.querySelectorAll("[data-gjoin]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        const r = await api("/groups/" + btn.dataset.gjoin + "/join", { method: "POST" });
        toast(r.joined ? "เข้าร่วมกลุ่มแล้ว" : "ออกจากกลุ่มแล้ว");
        ROUTES.community(el);
      } catch (err) { toast(err.message, true); }
    });
  });
};

let lbTab = "global";

ROUTES.leaderboard = async (el) => {
  document.title = "กระดานผู้นำ — LEVEL UP";
  const data = await api("/leaderboard");
  const tabs = [
    ["global", "ยศทั่วโลก (EXP)"],
    ["skill", "ยศสกิล (สกิลที่ปลดล็อก)"],
    ["community", "ยศชุมชน (การมีส่วนร่วม)"],
  ];
  const medal = (i) => i < 3 ? '<span class="medal medal-' + (i + 1) + '">' + (i + 1) + "</span>" : "<b>" + (i + 1) + "</b>";
  const rows = (list, valLabel, valFn) =>
    '<div class="table-wrap"><table class="table"><tr><th>อันดับ</th><th>นักผจญภัย</th><th>LV</th><th>' + valLabel + "</th></tr>" +
    list.map((u, i) =>
      '<tr class="' + (me && u.id === me.user.id ? "me-row" : "") + '"><td>' + medal(i) + "</td>" +
      "<td>" + esc(u.display_name) + ' <small class="muted">@' + esc(u.username) + "</small></td>" +
      "<td>" + u.level + "</td><td>" + valFn(u) + "</td></tr>"
    ).join("") + "</table></div>";
  const table =
    lbTab === "global" ? rows(data.global, "EXP รวม", (u) => fmtN(u.exp))
    : lbTab === "skill" ? rows(data.skill, "สกิล", (u) => u.skills + " สกิล")
    : rows(data.community, "คะแนนชุมชน", (u) => fmtN(u.score));
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">กระดานผู้นำ</h1>' +
    '<p class="page-sub">คุณอยู่อันดับ ' + data.my_global_rank + ' ของโลก — สู้ ๆ!</p></div></div>' +
    '<div class="tab-bar">' + tabs.map((t) =>
      '<button class="tab' + (lbTab === t[0] ? " active" : "") + '" data-tab="' + t[0] + '">' + t[1] + "</button>"
    ).join("") + "</div>" +
    '<div class="panel">' + table + "</div>";
  el.querySelectorAll("[data-tab]").forEach((tab) => {
    tab.addEventListener("click", () => { lbTab = tab.dataset.tab; ROUTES.leaderboard(el); });
  });
};

const marketState = { q: "", type: null };

ROUTES.market = async (el) => {
  document.title = "มาร์เก็ตเพลสความรู้ — LEVEL UP";
  await refreshMe();
  const params = new URLSearchParams();
  if (marketState.q) params.set("q", marketState.q);
  if (marketState.type) params.set("type", marketState.type);
  const products = await api("/products" + (params.toString() ? "?" + params.toString() : ""));
  const chips = ['<button class="chip' + (!marketState.type ? " active" : "") + '" data-t="">ทั้งหมด</button>']
    .concat(Object.keys(PRODUCT_TYPE_LABEL).map((t) =>
      '<button class="chip' + (marketState.type === t ? " active" : "") + '" data-t="' + t + '">' + PRODUCT_TYPE_LABEL[t] + "</button>"));
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">มาร์เก็ตเพลสความรู้</h1>' +
    '<p class="page-sub">ซื้อขายความรู้ดิจิทัล ราคาไฮบริดโดย AI · เหรียญของคุณ: ' + fmtN(me.user.coins) + " เหรียญ</p></div>" +
    '<div class="page-actions"><a class="btn btn-primary" href="#/creator">ขายความรู้ของคุณ</a>' +
    '<a class="btn btn-ghost" href="#/wallet">ประวัติการซื้อ</a></div></div>' +
    '<div class="chat-input-row" style="max-width:420px;margin-bottom:14px"><input type="text" id="marketQ" placeholder="ค้นหาสินค้า..." value="' + esc(marketState.q) + '">' +
    '<button class="btn btn-primary" id="marketSearchBtn">ค้นหา</button></div>' +
    '<div class="chip-row" id="marketChips">' + chips.join("") + "</div>" +
    '<div class="grid-3">' +
    (products.length
      ? products.map((p) =>
        '<a class="panel" href="#/product/' + p.id + '" style="text-decoration:none;color:inherit;display:block">' +
        '<div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:10px;flex-wrap:wrap">' +
        '<span class="badge b-ai">' + PRODUCT_TYPE_LABEL[p.type] + "</span>" +
        (p.rating ? '<span class="small">' + starsHtml(p.rating) + " " + p.rating + "</span>" : '<span class="small muted">ยังไม่มีรีวิว</span>') + "</div>" +
        '<b style="font-size:1.02rem;line-height:1.5;display:block">' + esc(p.title) + "</b>" +
        '<p class="small muted" style="margin:8px 0 4px">โดย ' + esc(p.seller_name) + " · ขายแล้ว " + p.sold + " ชิ้น</p>" +
        '<hr class="divider" style="margin:10px 0"><div style="display:flex;justify-content:space-between;align-items:center">' +
        '<b style="color:#fde68a;font-size:1.15rem">' + fmtN(p.price) + ' เหรียญ</b><span class="hint">เริ่มต้นสัญญาใช้ส่วนตัว</span></div></a>'
      ).join("")
      : '<div class="empty" style="grid-column:1/-1">ไม่พบสินค้า ลองค้นหาคำอื่น หรือเป็นคนแรกที่ลงขาย!</div>') +
    "</div>";
  el.querySelector("#marketSearchBtn").addEventListener("click", () => {
    marketState.q = el.querySelector("#marketQ").value.trim();
    ROUTES.market(el);
  });
  el.querySelector("#marketQ").addEventListener("keydown", (e) => {
    if (e.key === "Enter") { marketState.q = e.target.value.trim(); ROUTES.market(el); }
  });
  el.querySelectorAll("#marketChips .chip").forEach((chip) => {
    chip.addEventListener("click", () => { marketState.type = chip.dataset.t || null; ROUTES.market(el); });
  });
};

ROUTES.product = async (el, id) => {
  const data = await api("/products/" + id);
  const p = data.product;
  document.title = p.title + " — LEVEL UP";
  await refreshMe();
  const isMine = p.seller_id === me.user.id;
  let selected = "personal";
  const licenseRow = (code, name, mult, desc) => {
    const price = Math.round(p.price * mult);
    return '<button class="license-option' + (code === selected ? " selected" : "") + '" data-license="' + code + '">' +
      '<span class="lo-main"><b>' + name + " · " + fmtN(price) + ' เหรียญ</b><small>' + desc + " (x" + mult + ')</small></span></button>';
  };
  el.innerHTML =
    '<div class="page-head"><div><a class="small" href="#/market" style="color:#67e8f9;text-decoration:none">← กลับมาร์เก็ตเพลส</a>' +
    '<h1 class="page-title" style="margin-top:6px">' + esc(p.title) + "</h1></div></div>" +
    '<div class="grid-2"><div class="panel">' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">' +
    '<span class="badge b-ai">' + PRODUCT_TYPE_LABEL[p.type] + "</span>" +
    (p.rating ? '<span class="badge b-easy">' + starsHtml(p.rating) + " " + p.rating + " (" + p.reviews + ' รีวิว)</span>' : "") +
    '<span class="badge b-evidence">ขายแล้ว ' + p.sold + " ชิ้น</span></div>" +
    '<p style="line-height:1.8">' + esc(p.description) + "</p>" +
    (p.outline ? '<hr class="divider"><b class="small">เค้าโครงเนื้อหา</b><p class="small muted" style="margin-top:6px;line-height:1.8">' + esc(p.outline) + "</p>" : "") +
    '<hr class="divider"><div class="kv"><span>ผู้ขาย</span><b>' + esc(p.seller_name) + " (LV " + p.seller_level + ')</b></div>' +
    '<div class="kv"><span>ลงขายเมื่อ</span><b>' + fmtDT(p.created_at) + "</b></div>" +
    '<div class="kv"><span>ราคาพื้นฐาน</span><b style="color:#fde68a">' + fmtN(p.price) + " เหรียญ</b></div></div>" +
    '<div class="panel"><div class="panel-title">เลือกสัญญาอนุญาตแล้วซื้อ</div>' +
    (isMine
      ? '<div class="ai-note">นี่คือสินค้าของคุณเอง ติดตามยอดขายได้ที่<a href="#/creator" style="color:#67e8f9"> แดชบอร์ดผู้สร้าง</a></div>'
      : '<div class="license-options" id="licenseList">' +
        LICENSE_INFO.map((l) => licenseRow(l[0], l[1], l[2], l[3])).join("") +
        '</div><div class="ai-note" style="margin-top:14px">ยอดเหรียญของคุณ: <b>' + fmtN(me.user.coins) + " เหรียญ</b> · ซื้อแล้วรีวิวได้ทันที</div>" +
        '<button class="btn btn-primary btn-lg" style="width:100%;margin-top:16px" id="buyBtn">ยืนยันการซื้อ (' + fmtN(p.price) + " เหรียญ)</button>") +
    (data.my_purchases.length
      ? '<hr class="divider"><b class="small">สัญญาที่คุณซื้อแล้ว:</b><div class="chip-row" style="margin-top:10px;margin-bottom:0">' +
        data.my_purchases.map((x) => '<span class="chip active" style="cursor:default">' + (LICENSE_INFO.find((l) => l[0] === x.license_type) || ["", x.license_type])[1] + " · " + fmtN(x.price_paid) + " เหรียญ</span>").join("") + "</div>"
      : "") +
    "</div></div>" +
    '<div class="panel" style="margin-top:18px"><div class="panel-title">รีวิว (' + p.reviews + ")</div>" +
    '<div class="item-rows" style="margin-bottom:16px">' +
    (data.reviews.length
      ? data.reviews.map((r) =>
        '<div class="post-card"><div class="post-head">' + avatarHtml(r.display_name) +
        "<div><b>" + esc(r.display_name) + "</b><br><small>" + fmtDT(r.created_at) + "</small></div></div>" +
        starsHtml(r.rating) + '<p style="margin-top:8px">' + esc(r.comment) + "</p></div>"
      ).join("")
      : '<div class="empty">ยังไม่มีรีวิว</div>') +
    "</div>" +
    (data.my_purchases.length
      ? '<b class="small">เขียนรีวิวของคุณ</b><div class="grid-2" style="margin-top:10px;align-items:end">' +
        '<div class="field" style="margin:0"><label>คะแนน (1-5)</label><select id="reviewRating">' +
        [5, 4, 3, 2, 1].map((n) => '<option value="' + n + '">' + n + " ดาว</option>").join("") + "</select></div>" +
        '<div class="field" style="margin:0"><label>คอมเมนต์</label><input type="text" id="reviewComment" maxlength="300"></div></div>' +
        '<button class="btn btn-primary btn-sm" style="margin-top:12px" id="reviewBtn">ส่งรีวิว</button>'
      : '<div class="ai-note">ซื้อสินค้านี้ก่อนจึงจะรีวิวได้ (รีวิวจริงจากผู้ซื้อจริงเท่านั้น)</div>') +
    "</div>";
  if (!isMine) {
    const updateBuyBtn = () => {
      const info = LICENSE_INFO.find((l) => l[0] === selected);
      el.querySelector("#buyBtn").textContent = "ยืนยันการซื้อ (" + fmtN(Math.round(p.price * info[2])) + " เหรียญ)";
    };
    el.querySelectorAll(".license-option").forEach((opt) => {
      opt.addEventListener("click", () => {
        selected = opt.dataset.license;
        el.querySelectorAll(".license-option").forEach((o) => o.classList.toggle("selected", o === opt));
        updateBuyBtn();
      });
    });
    el.querySelector("#buyBtn").addEventListener("click", async () => {
      try {
        const r = await api("/products/" + id + "/purchase", { method: "POST", body: { license: selected } });
        await refreshMe();
        updateNav();
        toast("ซื้อสำเร็จ! ใช้ " + fmtN(r.price_paid) + " เหรียญ ไปรีวิวได้เลย");
        ROUTES.product(el, id);
      } catch (err) { toast(err.message, true); }
    });
  }
  const reviewBtn = el.querySelector("#reviewBtn");
  if (reviewBtn) {
    reviewBtn.addEventListener("click", async () => {
      try {
        await api("/products/" + id + "/reviews", {
          method: "POST",
          body: { rating: el.querySelector("#reviewRating").value, comment: el.querySelector("#reviewComment").value },
        });
        toast("ขอบคุณสำหรับรีวิว!");
        ROUTES.product(el, id);
      } catch (err) { toast(err.message, true); }
    });
  }
};

ROUTES.creator = async (el) => {
  document.title = "แดชบอร์ดผู้สร้าง — LEVEL UP";
  const data = await api("/products/mine");
  const revenue = data.products.reduce((s, p) => s + (p.revenue || 0), 0);
  const sold = data.products.reduce((s, p) => s + (p.sold || 0), 0);
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">แดชบอร์ดผู้สร้าง</h1>' +
    '<p class="page-sub">ลงขายความรู้ ติดตามยอดขาย รีวิว และรายได้</p></div></div>' +
    '<div class="grid-4" style="margin-bottom:18px">' +
    '<div class="stat-mini"><span>สินค้าทั้งหมด</span><b>' + data.products.length + "</b></div>" +
    '<div class="stat-mini"><span>ขายแล้ว</span><b>' + sold + " ชิ้น</b></div>" +
    '<div class="stat-mini"><span>รายได้รวม</span><b>' + fmtN(revenue) + "</b></div>" +
    '<div class="stat-mini"><span>รีวิวที่ได้รับ</span><b>' + data.reviews.length + "</b></div></div>" +
    '<div class="grid-2"><div class="panel"><div class="panel-title">ลงขายสินค้าใหม่ (ราคาโดย AI)</div>' +
    '<div class="field"><label>ชื่อสินค้า</label><input type="text" id="pTitle" maxlength="120"></div>' +
    '<div class="field"><label>ประเภท</label><select id="pType">' +
    Object.keys(PRODUCT_TYPE_LABEL).map((t) => '<option value="' + t + '">' + PRODUCT_TYPE_LABEL[t] + "</option>").join("") + "</select></div>" +
    '<div class="field"><label>คำอธิบาย (อย่างน้อย 50 ตัวอักษร — AI ใช้ประเมินคุณภาพ)</label><textarea id="pDesc"></textarea></div>' +
    '<div class="field"><label>เค้าโครงเนื้อหา (ช่วยเพิ่มคะแนนความครบถ้วน)</label><textarea id="pOutline" style="min-height:70px"></textarea></div>' +
    '<button class="btn btn-primary" id="evalBtn">ให้ AI ประเมินราคา</button>' +
    '<div id="evalResult" style="margin-top:16px"></div></div>' +
    '<div><div class="panel"><div class="panel-title">สินค้าของฉัน</div><div class="item-rows">' +
    (data.products.length
      ? data.products.map((p) =>
        '<a class="item-row" href="#/product/' + p.id + '" style="text-decoration:none;color:inherit">' +
        '<div class="item-main"><div class="item-title">' + esc(p.title) + "</div>" +
        '<div class="item-sub">' + PRODUCT_TYPE_LABEL[p.type] + " · " + fmtN(p.price) + " เหรียญ · ขายแล้ว " + p.sold + " ชิ้น · รายได้ " + fmtN(p.revenue) + "</div></div>" +
        '<div class="item-side">' + (p.rating ? starsHtml(p.rating) : '<span class="small muted">ยังไม่มีรีวิว</span>') + "</div></a>"
      ).join("")
      : '<div class="empty">ยังไม่มีสินค้า เริ่มลงขายชิ้นแรกทางซ้ายได้เลย</div>') +
    "</div></div>" +
    (data.reviews.length
      ? '<div class="panel"><div class="panel-title">รีวิวล่าสุดที่ได้รับ</div><div class="item-rows">' +
        data.reviews.map((r) =>
          '<div class="post-card"><div class="post-head"><b>' + esc(r.display_name) + '</b><small>บน ' + esc(r.title) + "</small></div>" +
          starsHtml(r.rating) + '<p class="small" style="margin-top:6px">' + esc(r.comment) + "</p></div>"
        ).join("") + "</div></div>"
      : "") +
    "</div></div>";
  el.querySelector("#evalBtn").addEventListener("click", async () => {
    const box = el.querySelector("#evalResult");
    try {
      const r = await api("/products/evaluate", {
        method: "POST",
        body: {
          title: el.querySelector("#pTitle").value.trim(),
          type: el.querySelector("#pType").value,
          description: el.querySelector("#pDesc").value.trim(),
          outline: el.querySelector("#pOutline").value.trim(),
        },
      });
      box.innerHTML =
        '<div class="ai-note"><b>AI ประเมินเสร็จแล้ว</b><br>' +
        r.breakdown.map((b) => "· " + esc(b)).join("<br>") +
        '<hr class="divider" style="margin:10px 0"><div class="inline-actions" style="justify-content:space-between">' +
        '<b style="color:#fde68a;font-size:1.1rem">' + fmtN(r.price) + " เหรียญ</b>" +
        '<button class="btn btn-primary" id="publishBtn">ตั้งราคานี้และลงขาย</button></div></div>';
      box.querySelector("#publishBtn").addEventListener("click", async () => {
        try {
          const product = await api("/products", {
            method: "POST",
            body: {
              title: el.querySelector("#pTitle").value.trim(),
              type: el.querySelector("#pType").value,
              description: el.querySelector("#pDesc").value.trim(),
              outline: el.querySelector("#pOutline").value.trim(),
              price: r.price,
            },
          });
          toast("ลงขายสินค้าแล้ว!");
          go("#/product/" + product.id);
        } catch (err) { toast(err.message, true); }
      });
    } catch (err) {
      box.innerHTML = '<div class="ai-note" style="border-color:rgba(252,165,165,.45)">' + esc(err.message) + "</div>";
    }
  });
};

ROUTES.wallet = async (el) => {
  document.title = "กระเป๋าเงิน — LEVEL UP";
  await refreshMe();
  const w = await api("/wallet");
  const purchases = await api("/purchases");
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">กระเป๋าเงิน</h1>' +
    '<p class="page-sub">สกุลเงินเดียวในระบบ: เหรียญ LU</p></div></div>' +
    '<div class="grid-2"><div class="panel" style="text-align:center">' +
    '<div class="muted small">ยอดเหรียญของคุณ</div>' +
    '<div style="font-size:3rem;font-weight:800;background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent">' + fmtN(w.balance) + "</div>" +
    '<hr class="divider"><div class="grid-2">' +
    '<div><b class="small">รางวัลรายเดือน</b>' +
    '<p class="hint" style="margin:6px 0">เควสผ่านเดือนนี้ ' + w.monthly.approved_this_month + "/" + w.monthly.required + " อัน</p>" +
    (w.monthly.claimed ? '<span class="badge s-approved">รับเดือนนี้แล้ว</span>'
      : w.monthly.eligible ? '<button class="btn btn-primary btn-sm" id="claimMonthly">รับรางวัลรายเดือน</button>'
      : '<span class="badge s-inprogress">ยังไม่ผ่านเงื่อนไข</span>') + "</div>" +
    '<div><b class="small">รางวัลครบรอบ 1 ปี</b>' +
    '<p class="hint" style="margin:6px 0">เป็นสมาชิกแล้ว ' + w.anniversary.days_since_join + "/" + w.anniversary.required_days + " วัน</p>" +
    (w.anniversary.claimed ? '<span class="badge s-approved">รับแล้ว</span>'
      : w.anniversary.eligible ? '<button class="btn btn-primary btn-sm" id="claimAnniv">รับรางวัล 1,000 เหรียญ</button>'
      : '<span class="badge s-inprogress">ยังไม่ครบกำหนด</span>') + "</div></div></div>" +
    '<div class="panel"><div class="panel-title">กติกาเศรษฐกิจ</div>' +
    '<div class="kv"><span>ทำเควสได้อะไร</span><b>EXP เท่านั้น (ไม่ได้เหรียญ)</b></div>' +
    '<div class="kv"><span>รางวัลรายเดือน</span><b>300 เหรียญ + 20/เควส (สูงสุด +200)</b></div>' +
    '<div class="kv"><span>เงื่อนไขรายเดือน</span><b>เควสผ่าน 3 อันในเดือนนั้น</b></div>' +
    '<div class="kv"><span>รางวัลครบรอบ</span><b>1,000 เหรียญ เมื่อครบ 365 วัน</b></div>' +
    '<div class="kv"><span>แหล่งเหรียญอื่น</span><b>แอดมินมอบเหรียญ (มีบันทึกทุกครั้ง)</b></div>' +
    '<div class="kv"><span>ใช้เหรียญทำอะไร</span><b>ซื้อสินค้าในมาร์เก็ตเพลส</b></div>' +
    '<div class="ai-note" style="margin-top:14px">รางวัลรายเดือนมีส่วนของ AI Evaluation โบนัสตามจำนวนกิจกรรมที่ผ่านการตรวจสอบในเดือนนั้น</div></div></div>' +
    '<div class="grid-2" style="margin-top:18px">' +
    '<div class="panel"><div class="panel-title">ประวัติธุรกรรม</div><div class="table-wrap"><table class="table">' +
    "<tr><th>วันที่</th><th>รายการ</th><th>จำนวน</th></tr>" +
    (w.transactions.length
      ? w.transactions.map((t) =>
        "<tr><td class='small'>" + fmtDT(t.created_at) + "</td><td>" + esc(t.reason) + "</td><td class='" +
        (t.amount >= 0 ? "tx-plus" : "tx-minus") + "'>" + (t.amount >= 0 ? "+" : "") + fmtN(t.amount) + "</td></tr>"
      ).join("")
      : "<tr><td colspan='3'>ยังไม่มีธุรกรรม</td></tr>") +
    "</table></div></div>" +
    '<div class="panel"><div class="panel-title">สินค้าที่ซื้อแล้ว (' + purchases.length + ")</div><div class='item-rows'>" +
    (purchases.length
      ? purchases.map((x) =>
        '<a class="item-row" href="#/product/' + x.product_id + '" style="text-decoration:none;color:inherit">' +
        '<div class="item-main"><div class="item-title">' + esc(x.title) + "</div>" +
        '<div class="item-sub">' + (LICENSE_INFO.find((l) => l[0] === x.license_type) || ["", x.license_type])[1] + " · " + fmtDT(x.created_at) + "</div></div>" +
        '<div class="item-side"><span class="tx-minus">' + fmtN(x.price_paid) + " เหรียญ</span></div></a>"
      ).join("")
      : '<div class="empty">ยังไม่ได้ซื้ออะไรเลย ลองไปดูมาร์เก็ตเพลสดูสิ</div>') +
    "</div></div></div>";
  const cm = el.querySelector("#claimMonthly");
  if (cm) {
    cm.addEventListener("click", async () => {
      try {
        const r = await api("/wallet/claim/monthly", { method: "POST" });
        await refreshMe();
        updateNav();
        toast("ได้รับ " + fmtN(r.amount) + " เหรียญ!");
        ROUTES.wallet(el);
      } catch (err) { toast(err.message, true); }
    });
  }
  const ca = el.querySelector("#claimAnniv");
  if (ca) {
    ca.addEventListener("click", async () => {
      try {
        const r = await api("/wallet/claim/anniversary", { method: "POST" });
        await refreshMe();
        updateNav();
        toast("Happy Anniversary! ได้รับ " + fmtN(r.amount) + " เหรียญ");
        ROUTES.wallet(el);
      } catch (err) { toast(err.message, true); }
    });
  }
};

ROUTES.achievements = async (el) => {
  document.title = "ความสำเร็จ — LEVEL UP";
  const list = await api("/achievements");
  const earned = list.filter((a) => a.earned_at);
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">ความสำเร็จ</h1>' +
    '<p class="page-sub">ได้รับ ' + earned.length + " จาก " + list.length + " รางวัล · ทุกความสำเร็จให้ +50 EXP</p></div></div>" +
    '<div class="ach-grid">' +
    list.map((a) =>
      '<div class="ach-card ' + (a.earned_at ? "earned" : "locked") + '"><b>' + (a.earned_at ? "🏆 " : "🔒 ") + esc(a.name) + "</b>" +
      "<small>" + esc(a.description) + "</small>" +
      (a.earned_at ? '<div class="ach-when">ได้รับเมื่อ ' + fmtDT(a.earned_at) + "</div>" : '<div class="ach-when">ยังไม่ปลดล็อก</div>') +
      "</div>"
    ).join("") + "</div>";
};

ROUTES.settings = async (el) => {
  document.title = "ตั้งค่า — LEVEL UP";
  const u = me.user;
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">ตั้งค่า</h1><p class="page-sub">ข้อมูลส่วนตัวและความปลอดภัย</p></div></div>' +
    '<div class="grid-2"><div class="panel"><div class="panel-title">โปรไฟล์</div>' +
    '<form id="profileForm">' +
    '<div class="field"><label>ชื่อที่แสดง</label><input type="text" id="displayName" value="' + esc(u.display_name) + '"></div>' +
    '<div class="field"><label>แนะนำตัว (Bio)</label><textarea id="bio" maxlength="300">' + esc(u.bio) + "</textarea></div>" +
    '<div class="kv"><span>ชื่อผู้ใช้</span><b>@' + esc(u.username) + "</b></div>" +
    '<div class="kv"><span>วันเกิด (แก้ไม่ได้เพื่อความปลอดภัยของระบบคัดกรองอายุ)</span><b>' + esc(u.birthdate || "-") + "</b></div>" +
    '<button class="btn btn-primary" style="margin-top:14px">บันทึกโปรไฟล์</button></form></div>' +
    '<div><div class="panel"><div class="panel-title">เปลี่ยนรหัสผ่าน</div>' +
    '<form id="pwForm">' +
    '<div class="field"><label>รหัสผ่านเดิม</label><input type="password" id="oldPw" required></div>' +
    '<div class="field"><label>รหัสผ่านใหม่ (อย่างน้อย 4 ตัว)</label><input type="password" id="newPw" required></div>' +
    '<button class="btn btn-primary">เปลี่ยนรหัสผ่าน</button></form></div>' +
    '<div class="panel"><div class="panel-title">โลกของฉัน</div>' +
    '<p class="hint" style="margin-bottom:12px">เปลี่ยนธีมสีของทั้งเว็บได้ที่หน้า My World</p>' +
    '<a class="btn btn-ghost" href="#/world">ไปหน้า My World</a></div>' +
    '<div class="panel"><div class="panel-title">เซสชัน</div>' +
    '<p class="hint" style="margin-bottom:12px">ออกจากระบบในอุปกรณ์นี้ (ข้อมูลทั้งหมดยังอยู่ในบัญชี)</p>' +
    '<button class="btn btn-ghost" id="logoutBtn2" style="color:#fca5a5;border-color:rgba(252,165,165,.4)">ออกจากระบบ</button></div></div></div>';
  el.querySelector("#profileForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await api("/me", {
        method: "PUT",
        body: { display_name: el.querySelector("#displayName").value.trim(), bio: el.querySelector("#bio").value },
      });
      await refreshMe();
      updateNav();
      toast("บันทึกโปรไฟล์แล้ว");
    } catch (err) { toast(err.message, true); }
  });
  el.querySelector("#pwForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await api("/me/password", {
        method: "POST",
        body: { old_password: el.querySelector("#oldPw").value, new_password: el.querySelector("#newPw").value },
      });
      toast("เปลี่ยนรหัสผ่านสำเร็จ");
      el.querySelector("#pwForm").reset();
    } catch (err) { toast(err.message, true); }
  });
  el.querySelector("#logoutBtn2").addEventListener("click", async () => {
    try { await api("/auth/logout", { method: "POST" }); } catch (err) {}
    token = null;
    localStorage.removeItem("lu_token");
    me = null;
    delete document.body.dataset.theme;
    updateNav();
    go("#/");
    toast("ออกจากระบบแล้ว");
  });
};

let adminTab = "attempts";

ROUTES.admin = async (el) => {
  document.title = "ห้องแอดมิน — LEVEL UP";
  const stats = await api("/admin/stats");
  const tabs = [["attempts", "รอตรวจเควส"], ["users", "ผู้ใช้"], ["products", "สินค้า"]];
  let body = "";
  if (adminTab === "attempts") {
    const list = await api("/admin/attempts");
    body = '<div class="item-rows">' +
      (list.length
        ? list.map((a) =>
          '<div class="post-card"><div class="post-head">' + avatarHtml(a.display_name) +
          "<div><b>" + esc(a.display_name) + '</b> <small class="muted">@' + esc(a.username) + "</small><br>" +
          "<small>" + esc(a.quest_title) + " (+" + a.exp_reward + " EXP) · " + fmtDT(a.submitted_at) + "</small></div></div>" +
          '<div class="evidence-box">' + esc(a.evidence) + "</div>" +
          '<div class="inline-actions" style="margin-top:12px">' +
          '<button class="btn btn-primary btn-sm" data-a="' + a.id + '">อนุมัติ</button>' +
          '<button class="btn btn-ghost btn-sm" data-r="' + a.id + '">ปฏิเสธ</button></div></div>'
        ).join("")
        : '<div class="empty">ไม่มีรายการรอตรวจ 🎉</div>') + "</div>";
  } else if (adminTab === "users") {
    const users = await api("/admin/users");
    body = '<div class="table-wrap"><table class="table"><tr><th>ผู้ใช้</th><th>สถานะ</th><th>LV</th><th>EXP</th><th>เหรียญ</th><th>มอบเหรียญ</th><th>สิทธิ์</th></tr>' +
      users.map((u) =>
        "<tr><td><b>" + esc(u.display_name) + "</b> <small class='muted'>@" + esc(u.username) + "</small><br><small class='muted'>เข้าร่วม " + fmtDT(u.created_at) + "</small></td>" +
        "<td>" + (u.role === "admin" ? '<span class="badge b-ai">แอดมิน</span>' : '<span class="badge b-self">ผู้ใช้</span>') + "</td>" +
        "<td>" + u.level + "</td><td>" + fmtN(u.exp) + "</td><td>" + fmtN(u.coins) + "</td>" +
        '<td><div class="inline-actions"><input type="number" placeholder="จำนวน" style="width:90px" data-gamount="' + u.id + '">' +
        '<button class="btn btn-primary btn-sm" data-grant="' + u.id + '">มอบ</button></div></td>' +
        '<td><button class="btn btn-ghost btn-sm" data-role="' + u.id + '" data-val="' + (u.role === "admin" ? "user" : "admin") + '">' +
        (u.role === "admin" ? "ปลดสิทธิ์แอดมิน" : "ตั้งเป็นแอดมิน") + "</button></td></tr>"
      ).join("") + "</table></div>";
  } else {
    const products = await api("/admin/products");
    body = '<div class="table-wrap"><table class="table"><tr><th>สินค้า</th><th>ผู้ขาย</th><th>ราคา</th><th>ขายแล้ว</th><th>สถานะ</th><th></th></tr>' +
      products.map((p) =>
        "<tr><td><b>" + esc(p.title) + "</b><br><small class='muted'>" + PRODUCT_TYPE_LABEL[p.type] + "</small></td>" +
        "<td>" + esc(p.seller_name) + "</td><td>" + fmtN(p.price) + "</td><td>" + p.sold + "</td>" +
        "<td>" + (p.status === "active" ? '<span class="badge s-approved">ขายอยู่</span>' : '<span class="badge s-rejected">ถูกถอด</span>') + "</td>" +
        '<td>' + (p.status === "active" ? '<button class="btn btn-ghost btn-sm" data-remove="' + p.id + '">ถอดออก</button>' : "") + "</td></tr>"
      ).join("") + "</table></div>";
  }
  const statCards = [
    ["ผู้ใช้", stats.users], ["เควส", stats.quests], ["รอตรวจ", stats.attempts_pending],
    ["เควสผ่านแล้ว", stats.attempts_approved], ["สินค้า", stats.products], ["การซื้อขาย", stats.purchases],
    ["โพสต์", stats.posts], ["เหรียญรวมในระบบ", fmtN(stats.coins_total)],
  ];
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">ห้องแอดมิน</h1>' +
    '<p class="page-sub">ภาพรวมระบบ การตรวจสอบ และการมอบเหรียญ (ทุกการมอบเหรียญถูกบันทึกเป็นธุรกรรม)</p></div></div>' +
    '<div class="grid-4" style="margin-bottom:18px">' +
    statCards.map((s) => '<div class="stat-mini"><span>' + s[0] + "</span><b>" + s[1] + "</b></div>").join("") + "</div>" +
    '<div class="tab-bar">' + tabs.map((t) =>
      '<button class="tab' + (adminTab === t[0] ? " active" : "") + '" data-tab="' + t[0] + '">' + t[1] + "</button>"
    ).join("") + "</div>" +
    '<div class="panel">' + body + "</div>";
  el.querySelectorAll("[data-tab]").forEach((tab) => {
    tab.addEventListener("click", () => { adminTab = tab.dataset.tab; ROUTES.admin(el); });
  });
  el.querySelectorAll("[data-a],[data-r]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const approve = !!btn.dataset.a;
      const id = btn.dataset.a || btn.dataset.r;
      try {
        await api("/attempts/" + id + "/decision", { method: "POST", body: { approve, note: "ตรวจสอบโดยแอดมิน" } });
        toast(approve ? "อนุมัติแล้ว" : "ปฏิเสธแล้ว");
        ROUTES.admin(el);
      } catch (err) { toast(err.message, true); }
    });
  });
  el.querySelectorAll("[data-grant]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.grant;
      const input = el.querySelector('[data-gamount="' + id + '"]');
      const amount = parseInt(input.value, 10);
      if (!amount) { toast("กรอกจำนวนเหรียญก่อน", true); return; }
      try {
        await api("/admin/users/" + id + "/grant", { method: "POST", body: { amount, reason: "รางวัลพิเศษ" } });
        toast("มอบเหรียญแล้ว");
        ROUTES.admin(el);
      } catch (err) { toast(err.message, true); }
    });
  });
  el.querySelectorAll("[data-role]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await api("/admin/users/" + btn.dataset.role + "/role", { method: "POST", body: { role: btn.dataset.val } });
        toast("เปลี่ยนสิทธิ์แล้ว");
        ROUTES.admin(el);
      } catch (err) { toast(err.message, true); }
    });
  });
  el.querySelectorAll("[data-remove]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await api("/admin/products/" + btn.dataset.remove + "/remove", { method: "POST" });
        toast("ถอดสินค้าออกแล้ว");
        ROUTES.admin(el);
      } catch (err) { toast(err.message, true); }
    });
  });
};

const navbar = document.getElementById("navbar");
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");

navToggle.addEventListener("click", () => {
  const open = navLinks.classList.toggle("open");
  navToggle.classList.toggle("open", open);
  navToggle.setAttribute("aria-expanded", String(open));
});

navLinks.addEventListener("click", (e) => {
  if (e.target.tagName === "A") {
    navLinks.classList.remove("open");
    navToggle.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  }
});

window.addEventListener(
  "scroll",
  () => {
    navbar.classList.toggle("scrolled", window.scrollY > 24);
  },
  { passive: true }
);

const io = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("visible");
      io.unobserve(entry.target);
    });
  },
  { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
);

document.querySelectorAll(".reveal").forEach((elx) => {
  const delay = Number(elx.dataset.delay || 0);
  if (delay) elx.style.transitionDelay = delay * 90 + "ms";
  io.observe(elx);
});

const counterIO = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const elx = entry.target;
      counterIO.unobserve(elx);
      const target = Number(elx.dataset.count);
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min((now - start) / 1400, 1);
        elx.textContent = Math.round(target * (1 - Math.pow(1 - progress, 3))).toLocaleString("en-US");
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  },
  { threshold: 0.6 }
);

document.querySelectorAll("[data-count]").forEach((elx) => counterIO.observe(elx));

const heroExpFill = document.querySelector(".hero .exp-fill");
if (heroExpFill) {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      heroExpFill.style.width = heroExpFill.dataset.width + "%";
    });
  });
}

const heroVisual = document.getElementById("heroVisual");
if (heroVisual && window.matchMedia("(pointer: fine)").matches) {
  window.addEventListener("mousemove", (event) => {
    const x = (event.clientX / window.innerWidth - 0.5) * 14;
    const y = (event.clientY / window.innerHeight - 0.5) * 14;
    heroVisual.style.transform = "translate(" + x + "px," + y + "px)";
  });
}

(async function boot() {
  if (token) {
    try {
      await refreshMe();
    } catch (err) {
      token = null;
      localStorage.removeItem("lu_token");
    }
  }
  updateNav();
  render();
})();
