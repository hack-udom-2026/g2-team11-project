let token = localStorage.getItem("lu_token") || null;
let me = null;
let adminGenPreview = null;

const CURRENCY = "XEN";
const GEN_PREVIEW_LABELS = {
  gen_alpha: "Gen Alpha",
  gen_z: "Gen Z",
  gen_y: "Gen Y",
  gen_x: "Gen X",
  boomer: "Boomer",
};
const QUEST_TYPE_LABEL = { daily: "ประจำวัน", learning: "การเรียนรู้", skill: "ทักษะ", life: "ชีวิต", challenge: "ท้าทาย", longterm: "ระยะยาว" };
const DIFF_LABEL = { easy: "ง่าย", medium: "กลาง", hard: "ยาก" };
const VERIFY_LABEL = { self_check: "ยืนยันด้วยตนเอง", manual_review: "ตรวจโดยผู้สร้างเควส/แอดมิน", self: "ยืนยันด้วยตนเอง", evidence: "ตรวจโดยผู้สร้างเควส/แอดมิน", ai: "ตรวจโดยผู้สร้างเควส/แอดมิน" };
function verifyLabel(v) { return VERIFY_LABEL[v] || v; }
const QUEST_STRUCTURE_LABEL = { main: "เควสหลัก", side: "เควสรอย", special: "เควสพิเศษ", boss: "Boss Quest" };
const QUEST_DURATION_LABEL = { daily: "รายวัน", weekly: "รายสัปดาห์", long_term: "ระยะยาว", monthly: "รายเดือน", milestone: "ไมล์สโตน" };
const DOMAIN_LABEL = {
  life: "Life · ชีวิต",
  academic: "Academic · วิชาการ",
  professional: "Professional · อาชีพ",
  business: "Business · ธุรกิจ",
  creative: "Creative · สร้างสรรค์",
  technology: "Technology · เทคโนโลยี",
  social: "Social · สังคม",
};
const PRODUCT_TYPE_LABEL = { summary: "สรุป", material: "เอกสารเรียน", template: "เทมเพลต", guide: "ไกด์", ebook: "อีบุ๊ก", course: "คอร์ส" };
const XEN_SOURCE_LABEL = {
  admin_grant: "แอดมินมอบ XEN",
  monthly_stipend: "รางวัลกิจกรรมรายเดือน",
  anniversary_reward: "รางวัลครบรอบ 1 ปี",
  marketplace_purchase: "ซื้อสินค้าในมาร์เก็ตเพลส",
  marketplace_sale: "ขายสินค้าในมาร์เก็ตเพลส",
  p2p_transfer_in: "รับโอน XEN จากเพื่อน",
  p2p_transfer_out: "โอน XEN ให้เพื่อน",
  migration_opening: "ยอดยกมาจากระบบเดิม",
};
const REWARD_TYPE_LABEL = { achievement: "ความสำเร็จ", title: "ยศ", badge: "เบดจ์" };
const DIMENSION_INFO = {
  overall_level: { label: "เลเวลรวม (Overall Level)", icon: "⭐", desc: "EXP จากทุกกิจกรรม ใช้ไต่เลเวลหลักของโปรไฟล์" },
  skill: { label: "ต้นไม้สกิล (Skill Tree)", icon: "🌳", desc: "EXP จากเควสประเภททักษะ และสกิลที่ปลดล็อก" },
  achievement: { label: "ความสำเร็จและเบดจ์ (Achievements & Badges)", icon: "🏆", desc: "EXP โบนัสจากรางวัล พร้อมคอลเลกชันเบดจ์และยศ" },
  learning: { label: "ความก้าวหน้าการเรียนรู้ (Learning Progress)", icon: "📚", desc: "EXP จากเควสการเรียนรู้และการศึกษา" },
};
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

const CREATE_TYPES = [
  ["general", "ทั่วไป", "📝"],
  ["flex", "Flex ความสำเร็จ", "🏆"],
  ["discussion", "หัวข้อถกเถียง", "💬"],
  ["question", "คำถาม", "❓"],
  ["article", "บทความ", "📰"],
  ["poll", "โพลล์", "📊"],
  ["photo", "รูปภาพ", "🖼️"],
  ["video", "วิดีโอ", "🎬"],
  ["idea", "ไอเดีย", "💡"],
  ["review", "รีวิว", "⭐"],
  ["challenge", "ชาเลนจ์", "⚔️"],
];
const POST_TYPE_LABEL = Object.fromEntries(CREATE_TYPES.map((t) => [t[0], t[1]]));
const POST_TYPE_EMOJI = Object.fromEntries(CREATE_TYPES.map((t) => [t[0], t[2]]));
const CATEGORY_LABEL = {
  life: "Life · ชีวิต",
  academic: "Academic · วิชาการ",
  professional: "Professional · อาชีพ",
  business: "Business · ธุรกิจ",
  creative: "Creative · สร้างสรรค์",
  technology: "Technology · เทคโนโลยี",
  social: "Social · สังคม",
};
const GROUP_VISIBILITY_LABEL = { public: "สาธารณะ", private: "ส่วนตัว" };
const VISIBILITY_LABEL = { public: "สาธารณะ", members: "สมาชิกเท่านั้น", followers: "ผู้ติดตามเท่านั้น", friends: "เพื่อนเท่านั้น", private: "ส่วนตัว (เฉพาะฉัน)" };
const REACTIONS = [
  { k: "like", e: "❤️", l: "ถูกใจ" },
  { k: "celebrate", e: "👏", l: "ยินดีด้วย" },
  { k: "insight", e: "💡", l: "ข้อคิดเยี่ยม" },
  { k: "support", e: "💪", l: "สู้ ๆ" },
  { k: "wow", e: "😮", l: "ว้าว" },
];
const VOTE_TYPES = ["discussion", "question", "idea"];
const POST_TITLE_REQUIRED = ["discussion", "question", "article", "review"];
const TITLE_PLACEHOLDER = {
  general: "หัวข้อโพสต์ (ไม่บังคับ)",
  flex: "Flex อะไรดี เช่น ผ่านเควสยากสำเร็จ!",
  discussion: "ตั้งหัวข้อถกเถียงให้ชัดเจน",
  question: "ตั้งคำถามให้ตรงประเด็น",
  article: "ตั้งชื่อบทความให้น่าคลิก",
  poll: "คำถามที่อยากให้โหวต",
  photo: "ชื่อรูป / แคปชันสั้น (ไม่บังคับ)",
  video: "ชื่อวิดีโอ (ไม่บังคับ)",
  idea: "สรุปไอเดียใน 1 บรรทัด",
  review: "รีวิวอะไรดี",
  challenge: "ชื่อชาเลนจ์",
};
const COMMUNITY_SECTIONS = [
  ["feed", "ฟีด", "📰"],
  ["discover", "Discover", "🧭"],
  ["forum", "ฟอรัม & ถาม-ตอบ", "🗂️"],
  ["groups", "กลุ่ม", "👥"],
  ["showcase", "Showcase", "🏆"],
  ["challenges", "ชาเลนจ์", "⚔️"],
];
const FORUM_FILTERS = [
  ["all", "ทั้งหมด"],
  ["discussion", "พูดคุยทั่วไป"],
  ["question", "คำถาม"],
];
const FEED_FILTERS = [
  ["foryou", "สำหรับคุณ (ตามสกิล)"],
  ["latest", "ล่าสุดทั้งหมด"],
];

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

function avatarHtml(name, url) {
  if (url) return '<img class="av av-img" src="' + esc(url) + '" alt="" loading="lazy">';
  const ch = String(name || "?").trim().charAt(0).toUpperCase();
  return '<span class="av">' + esc(ch) + "</span>";
}

function verifiedChip(ok) {
  return ok
    ? '<span class="verified-chip" title="ผ่านการยืนยันตัวตนแล้ว">✓ ยืนยันตัวตนแล้ว</span>'
    : '<span class="verified-chip no" title="ยังไม่ยืนยันตัวตน">ยังไม่ยืนยันตัวตน</span>';
}

function xenHtml(amount) {
  const n = Number(amount || 0);
  return '<b class="xen-num">' + fmtN(n) + "</b> <span class=\"xen-unit\">" + CURRENCY + "</span>";
}

function isAdminUser() {
  return !!(me && me.user && me.user.role === "admin");
}

function withGenPreview(path) {
  if (!isAdminUser() || !adminGenPreview) return path;
  return path + (path.includes("?") ? "&" : "?") + "preview_gen=" + encodeURIComponent(adminGenPreview);
}

function genPreviewControlHtml() {
  if (!isAdminUser()) return "";
  const options = Object.keys(GEN_PREVIEW_LABELS).map((key) =>
    '<option value="' + key + '"' + (adminGenPreview === key ? " selected" : "") + ">" + GEN_PREVIEW_LABELS[key] + "</option>"
  ).join("");
  return '<label class="gen-preview-control"><span>Gen Preview</span>' +
    '<select id="genPreviewSelect" aria-label="Gen Preview">' + options + "</select></label>";
}

function genPreviewBannerHtml() {
  if (!isAdminUser() || !adminGenPreview) return "";
  return '<div class="gen-preview-banner"><span>Previewing: ' + esc(GEN_PREVIEW_LABELS[adminGenPreview] || adminGenPreview) + "</span>" +
    '<button type="button" class="gen-preview-reset" id="genPreviewReset">Reset</button></div>';
}

function bindGenPreviewControls(root) {
  const select = root.querySelector("#genPreviewSelect");
  if (select) {
    select.addEventListener("change", () => {
      adminGenPreview = select.value || null;
      render();
    });
  }
  const reset = root.querySelector("#genPreviewReset");
  if (reset) {
    reset.addEventListener("click", () => {
      adminGenPreview = null;
      render();
    });
  }
}

function prefMapFrom(preferences) {
  const map = {};
  (preferences || []).forEach((pref) => {
    if (pref && pref.skill_domain) {
      map[pref.skill_domain] = {
        is_active: !!pref.is_active,
        focus_weight: Number(pref.focus_weight) || 0,
      };
    }
  });
  return map;
}

function focusToggleHtml(domain, prefMap) {
  const pref = prefMap[domain] || { is_active: false };
  const on = !!pref.is_active;
  return '<button type="button" class="focus-toggle' + (on ? " on" : "") + '" data-focus-domain="' + esc(domain) +
    '" aria-pressed="' + (on ? "true" : "false") + '">Focus ' + (on ? "ON" : "OFF") + "</button>";
}

function bindFocusToggles(root, prefMap, rerender) {
  root.querySelectorAll("[data-focus-domain]").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const domain = btn.dataset.focusDomain;
      const current = prefMap[domain] || { is_active: false };
      try {
        await api("/skill-preferences/" + encodeURIComponent(domain), {
          method: "PUT",
          body: { is_active: !current.is_active },
        });
        toast("อัปเดต Focus " + (SKILL_CATEGORY_LABEL[domain] || domain) + " แล้ว");
        await rerender();
      } catch (err) {
        toast(err.message, true);
      }
    });
  });
}

function dimBarHtml(dim) {
  const pct = Math.min(100, Math.round((dim.exp / dim.next_level_exp) * 100));
  return '<div class="pc-exp"><div class="pc-exp-label"><span>LV ' + dim.level + " · EXP " + fmtN(dim.exp) + " / " + fmtN(dim.next_level_exp) +
    '</span><span>' + pct + '%</span></div><div class="exp-track"><div class="exp-fill" style="width:' + pct + '%"></div></div></div>';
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

function miniProgressHtml(label, value, pct) {
  const safePct = Math.max(0, Math.min(100, Number(pct) || 0));
  return '<div class="mini-progress">' +
    '<div class="mini-progress-head"><span>' + esc(label) + "</span><b>" + esc(value) + "</b></div>" +
    '<div class="mini-track"><div class="mini-fill" style="width:' + safePct + '%"></div></div></div>';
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
    '<span class="badge b-' + esc(verifyLabelKey(q.verification)) + '">' + verifyLabel(q.verification) + "</span> " +
    '<span class="exp-chip">+' + q.exp_reward + " EXP</span>" +
    (q.structure ? ' <span class="badge st-' + esc(q.structure) + '">' + (QUEST_STRUCTURE_LABEL[q.structure] || q.structure) + "</span>" : "") +
    (q.duration_type ? ' <span class="badge b-dur">' + (QUEST_DURATION_LABEL[q.duration_type] || q.duration_type) + "</span>" : "") +
    (q.dev_domain ? ' <span class="badge b-dom">' + (DOMAIN_LABEL[q.dev_domain] || q.dev_domain) + "</span>" : "");
}

function verifyLabelKey(v) {
  return v === "self_check" || v === "self" ? "self_check" : "manual_review";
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
    '<a href="#/messages" class="nav-msg" aria-label="ข้อความ" title="ข้อความ">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 01-9 8.4 9.6 9.6 0 01-3.4-.6L4 21l1.4-4.2A8.2 8.2 0 013 11.5 8.4 8.4 0 0112 3a8.4 8.4 0 019 8.5z"/></svg>' +
    '<span class="nav-msg-badge" id="msgBadge" hidden></span></a>' +
    '<span class="xen-pill" title="ยอด XEN ในกระเป๋า (แยกจาก EXP)">◈ ' + fmtN(u.xen) + " " + CURRENCY + "</span>" +
    '<details class="user-menu"><summary>' + avatarHtml(u.display_name, u.avatar_url) +
    '<span class="um-name">' + esc(u.display_name) + (u.verified ? ' <i class="v-tick" title="ยืนยันตัวตนแล้ว">✓</i>' : "") + '</span>' +
    '<span class="um-level">LV ' + u.level + "</span></summary>" +
    '<div class="um-panel">' +
    (u.active_title ? '<div class="um-title">👑 ' + esc(u.active_title.name) + "</div>" : "") +
    '<a href="#/profile">โปรไฟล์ตัวละคร</a>' +
    '<a href="#/wallet">กระเป๋า XEN</a>' +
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
    adminGenPreview = null;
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

const DIMENSION_ORDER = ["overall_level", "skill", "achievement", "learning"];

function dimensionCardHtml(key, dim, extra, user) {
  const info = DIMENSION_INFO[key];
  const body = {
    overall_level: '<div class="dim-stats"><span>อันดับทั่วโลก <b>#' + (extra.global_rank || "-") + '</b></span><span>EXP ถัดไป <b>' + fmtN(dim.next_level_exp - dim.exp) + " EXP</b></span></div>",
    skill: '<div class="dim-stats"><span>สกิลที่ปลดล็อก <b>' + extra.unlocked_skills + '</b>/21</span><span>แต้มสกิล <b>' + extra.skill_points + "</b></span></div>" +
      '<a class="btn btn-ghost btn-sm" href="#/skills">ไปต้นไม้สกิล →</a>',
    achievement: '<div class="dim-stats"><span>ความสำเร็จ <b>' + extra.achievement.earned.achievement + "/" + extra.achievement.total.achievement + '</b></span><span>เบดจ์ <b>' + extra.achievement.earned.badge + "/" + extra.achievement.total.badge + '</b></span><span>ยศ <b>' + extra.achievement.earned.title + "/" + extra.achievement.total.title + "</b></span></div>" +
      '<a class="btn btn-ghost btn-sm" href="#/achievements">ดูรางวัลทั้งหมด →</a>',
    learning: '<div class="dim-stats"><span>เควสการเรียนรู้ที่ผ่าน <b>' + extra.learning.approved_learning_quests + "</b></span></div>" +
      '<a class="btn btn-ghost btn-sm" href="#/quests">หาเควสเรียนรู้ใหม่ →</a>',
  }[key];
  return '<div class="dim-card">' +
    '<div class="dim-head"><span class="dim-icon">' + info.icon + "</span><b>" + info.label + "</b></div>" +
    '<p class="dim-desc">' + info.desc + "</p>" +
    dimBarHtml(dim) + body + "</div>";
}

function activityIcon(e) {
  if (e.kind === "reward") {
    if (e.reward_type === "badge") return e.reward_icon || "🎖️";
    if (e.reward_type === "title") return "👑";
    return "🏆";
  }
  return { skill: "🌳", learning: "📚", achievement: "🏆", overall_level: "⚡" }[e.dimension_type] || "⚡";
}

ROUTES.dashboard = async (el) => {
  document.title = "แดชบอร์ด — LEVEL UP";
  await refreshMe();
  const [progress, activity, quests, skillData, rewardsData] = await Promise.all([
    api("/me/progress"),
    api("/me/activity"),
    api(withGenPreview("/quests")),
    api("/skills"),
    api("/rewards"),
  ]);
  const u = me.user;
  const overall = progress.dimensions.overall_level;
  const skillDim = progress.dimensions.skill;
  const learning = progress.dimensions.learning;
  const overallPct = Math.min(100, Math.round((overall.exp / overall.next_level_exp) * 100));
  const overallRemain = Math.max(0, overall.next_level_exp - overall.exp);
  const learningPct = Math.min(100, Math.round((learning.exp / learning.next_level_exp) * 100));
  const active = quests.filter((q) => q.my_submission && ["in_progress", "submitted"].includes(q.my_submission.status));
  const recommended = quests.filter((q) => !q.my_submission).slice(0, 3);
  const timeline = activity.slice(0, 8);

  const ringSvg = (pct) => {
    const safe = Math.max(0, Math.min(100, Number(pct) || 0));
    const r = 26;
    const c = 2 * Math.PI * r;
    const dash = (safe / 100) * c;
    return '<svg class="progress-ring-svg" viewBox="0 0 64 64" role="img" aria-label="' + safe + '%">' +
      '<circle class="ring-bg" cx="32" cy="32" r="' + r + '"></circle>' +
      '<circle class="ring-fg" cx="32" cy="32" r="' + r + '" stroke-dasharray="' + dash.toFixed(2) + " " + c.toFixed(2) + '" transform="rotate(-90 32 32)"></circle>' +
      '<text x="32" y="37" text-anchor="middle" class="ring-text">' + safe + "%</text></svg>";
  };

  const avatarInner = u.avatar_url
    ? '<img src="' + esc(u.avatar_url) + '" alt="" loading="lazy">'
    : esc(String(u.display_name || "?").trim().charAt(0).toUpperCase());

  // ---------- 1. Top Profile Hero Bar ----------
  const verifiedTick = u.verified
    ? '<i class="v-tick" title="ผ่านการยืนยันตัวตนแล้ว">✓</i>'
    : '<span class="verified-chip no sm" title="ยังไม่ยืนยันตัวตน">ยังไม่ยืนยัน</span>';
  const titleBadge = u.active_title
    ? '<span class="title-chip">👑 ' + esc(u.active_title.name) + "</span>"
    : '<span class="title-chip title-empty">ยังไม่มียศ</span>';
  const heroHtml =
    '<section class="dash-hero">' +
      '<div class="dash-hero-left">' +
        '<div class="dash-avatar">' + avatarInner + "</div>" +
        '<div class="dash-identity">' +
          '<div class="dash-name-row">' +
            '<span class="dash-name">' + esc(u.display_name) + "</span>" +
            verifiedTick + titleBadge +
            '<span class="dash-lv-pill">LV ' + overall.level + "</span>" +
          "</div>" +
          '<div class="dash-exp-bar">' +
            '<div class="dash-exp-meta"><span>EXP</span><span>' + fmtN(overall.exp) + " / " + fmtN(overall.next_level_exp) + " · " + overallPct + '%</span></div>' +
            '<div class="exp-track"><div class="exp-fill" style="width:' + overallPct + '%"></div></div>' +
          "</div>" +
        "</div>" +
      "</div>" +
      '<div class="dash-hero-right">' +
        '<div class="xen-pill">◈ ' + xenHtml(u.xen) + "</div>" +
        '<span class="xen-note">สกุลเงินภายใน — แยกกระเป๋าต่างหาก</span>' +
        genPreviewControlHtml() +
      "</div>" +
    "</section>";

  // ---------- 2. Middle Row: Unified 4-Card Grid ----------
  const overallCard =
    '<div class="dash-card">' +
      '<div class="dash-card-label">Overall Level</div>' +
      '<div class="dash-card-value">LV ' + overall.level + "</div>" +
      '<div class="dash-skill-row">' +
        '<div class="dash-skill-row-top"><span>Mastery</span><span>' + overallPct + "%</span></div>" +
        '<div class="dash-bar"><i style="width:' + overallPct + '%"></i></div>' +
      "</div>" +
      '<div class="dash-card-foot">เหลืออีก ' + fmtN(overallRemain) + " EXP ไปเลเวล " + (overall.level + 1) + "</div>" +
    "</div>";

  const allSkills = skillData.skills || [];
  const prefMap = prefMapFrom(skillData.preferences);
  const activeFocusCount = Object.keys(prefMap).filter((d) => prefMap[d].is_active).length;
  const unlockedSkills = allSkills.filter((s) => s.unlocked);
  const focusSkills = unlockedSkills.concat(allSkills.filter((s) => !s.unlocked))
    .sort((a, b) => {
      const pa = prefMap[a.category] && prefMap[a.category].is_active ? 1 : 0;
      const pb = prefMap[b.category] && prefMap[b.category].is_active ? 1 : 0;
      return (pb - pa) || (Number(b.unlocked) - Number(a.unlocked));
    })
    .slice(0, 4);
  const maxTierByCat = {};
  for (const s of allSkills) {
    maxTierByCat[s.category] = Math.max(maxTierByCat[s.category] || 3, s.tier);
  }
  const skillRows = focusSkills.length
    ? focusSkills.map((s) => {
      const maxTier = maxTierByCat[s.category] || 3;
      const pct = s.unlocked ? Math.round((s.tier / maxTier) * 100) : 0;
      const value = s.unlocked ? "Tier " + s.tier + "/" + maxTier : "ต้อง LV " + s.req_level;
      return '<div class="dash-skill-row">' +
        '<div class="dash-skill-row-top"><span>' + esc(s.name) + "</span><span>" + esc(value) + "</span></div>" +
        '<div class="skill-row-focus">' + focusToggleHtml(s.category, prefMap) + "</div>" +
        '<div class="dash-bar"><i style="width:' + pct + '%"></i></div></div>';
    }).join("")
    : '<div class="empty">ยังไม่มีสกิล</div>';
  const skillCard =
    '<div class="dash-card">' +
      '<div class="dash-card-label">Skill Tree</div>' +
      '<div class="dash-card-value">' + unlockedSkills.length + "/" + allSkills.length + "</div>" +
      skillRows +
      '<div class="dash-card-foot">Focus ' + activeFocusCount + "/7 · แต้มสกิล " + u.skill_points + "</div>" +
      '<a class="dash-card-link" href="#/skills">ไปต้นไม้สกิล →</a>' +
    "</div>";

  const rewardList = rewardsData.rewards || [];
  const achBadgeList = rewardList.filter((r) => r.reward_type === "achievement" || r.reward_type === "badge");
  const earnedAchBadge = achBadgeList.filter((r) => r.earned_at);
  const badgeList = rewardList.filter((r) => r.reward_type === "badge").slice(0, 6);
  const badgeRow = badgeList.map((r) =>
    '<span class="dash-badge-dot' + (r.earned_at ? " earned" : "") + '" title="' + esc(r.name) + (r.earned_at ? " · ปลดล็อกแล้ว" : " · ยังไม่ปลดล็อก") + '">' +
    esc(r.icon_url || "🎖️") + "</span>"
  ).join("");
  const nextReward = rewardList.find((r) => !r.earned_at && (r.reward_type === "achievement" || r.reward_type === "badge")) ||
    rewardList.find((r) => !r.earned_at);
  const nextMilestone = nextReward
    ? "<b>" + esc(nextReward.name) + "</b> — " + esc(nextReward.description || "")
    : "ปลดล็อกรางวัลครบทุกชิ้นแล้ว!";
  const achievementCard =
    '<div class="dash-card">' +
      '<div class="dash-card-label">Achievements &amp; Badges</div>' +
      '<div class="dash-card-value">' + earnedAchBadge.length + "/" + achBadgeList.length + "</div>" +
      '<div class="dash-badge-row">' + (badgeRow || '<span class="muted small">ยังไม่มีเบดจ์</span>') + "</div>" +
      '<div class="dash-next"><b>เป้าหมายถัดไป:</b> ' + nextMilestone + "</div>" +
      '<a class="dash-card-link" href="#/achievements">ดูรางวัลทั้งหมด →</a>' +
    "</div>";

  const trackProgress = (type) => {
    const set = quests.filter((q) => q.type === type);
    const done = set.filter((q) => q.my_submission && q.my_submission.status === "approved").length;
    return { done, total: set.length, pct: set.length ? Math.round((done / set.length) * 100) : 0 };
  };
  const tracks = [
    ["เส้นทางการเรียนรู้", trackProgress("learning")],
    ["นิสัยรายวัน", trackProgress("daily")],
    ["เป้าหมายระยะยาว", trackProgress("longterm")],
  ];
  const trackRows = tracks.map(([label, p]) =>
    '<div class="dash-skill-row">' +
      '<div class="dash-skill-row-top"><span>' + esc(label) + "</span><span>" + p.done + "/" + p.total + "</span></div>" +
      '<div class="dash-bar"><i style="width:' + p.pct + '%"></i></div></div>'
  ).join("");
  const learningCard =
    '<div class="dash-card">' +
      '<div class="dash-card-label">Learning Progress</div>' +
      '<div class="dash-ring-wrap">' +
        ringSvg(learningPct) +
        '<div><div class="dash-card-value">' + learningPct + "%</div>" +
        '<div class="dash-card-foot">LV ' + learning.level + " · EXP " + fmtN(learning.exp) + " / " + fmtN(learning.next_level_exp) + "</div></div>" +
      "</div>" +
      trackRows +
      '<div class="dash-card-foot">เควสการเรียนรู้ที่ผ่าน ' + progress.extra.learning.approved_learning_quests + " · สกิล LV " + skillDim.level + "</div>" +
    "</div>";

  const middleHtml =
    '<section class="dash-grid-4">' +
      overallCard + skillCard + achievementCard + learningCard +
    "</section>";

  // ---------- 3. Bottom Row: Active Quests (2fr) + Activity Timeline (1fr) ----------
  const activeRows = active.map((q) =>
    "<tr>" +
      "<td><b>" + esc(q.title) + '</b><div class="muted small">' + (QUEST_TYPE_LABEL[q.type] || q.type) + "</div></td>" +
      '<td><div class="quest-tags">' +
        '<span class="badge b-dur">' + (QUEST_DURATION_LABEL[q.duration_type] || q.duration_type || "-") + "</span>" +
        '<span class="badge b-dom">' + (DOMAIN_LABEL[q.dev_domain] || q.dev_domain || "-") + "</span>" +
        '<span class="badge b-' + esc(q.difficulty) + '">' + (DIFF_LABEL[q.difficulty] || q.difficulty) + "</span>" +
      "</div></td>" +
      '<td><span class="exp-chip">+' + q.exp_reward + " EXP</span></td>" +
      '<td><div class="quest-action-cell">' + attemptBadge(q.my_submission.status) +
        '<a class="btn btn-ghost btn-sm" href="#/quest/' + q.id + '">ไปที่เควส</a></div></td>' +
    "</tr>"
  ).join("");
  const questsHtml =
    '<div class="dash-panel dash-quests-panel">' +
      '<div class="dash-panel-head"><div class="dash-card-label">Active Quests</div>' +
        '<a class="dash-card-link" href="#/quests">ดูเควสทั้งหมด →</a></div>' +
      '<div class="table-wrap"><table class="table quest-table dash-quest-table">' +
        "<thead><tr><th>เควส</th><th>ระยะเวลา / โดเมน / ความยาก</th><th>รางวัล (EXP / Badge)</th><th>สถานะ / การจัดการ</th></tr></thead>" +
        "<tbody>" +
          (activeRows ||
            '<tr><td colspan="4"><div class="empty">ยังไม่มีเควสที่กำลังทำ — <a href="#/quests" style="color:var(--accent)">รับเควสแรกเลย!</a></div></td></tr>') +
        "</tbody>" +
      "</table></div>" +
      (recommended.length
        ? '<div class="dash-reco"><b class="small">แนะนำสำหรับคุณ:</b> ' +
          recommended.map((q) => '<a class="chip" href="#/quest/' + q.id + '">' + esc(q.title) + " · +" + q.exp_reward + " EXP</a>").join(" ") +
          "</div>"
        : "") +
    "</div>";

  const timelineHtml =
    '<div class="dash-panel dash-timeline-panel">' +
      '<div class="dash-panel-head"><div class="dash-card-label">Activity Timeline</div></div>' +
      (timeline.length
        ? '<div class="dash-timeline">' + timeline.map((e) =>
          '<div class="dash-tl-item"><div>' + activityIcon(e) + " " +
          (e.kind === "quest"
            ? "ผ่านเควส <b>" + esc(e.quest_title || "-") + "</b>"
            : "ปลดล็อกรางวัล <b>" + esc(e.reward_name || "-") + "</b> (" + (REWARD_TYPE_LABEL[e.reward_type] || e.reward_type) + ")") +
          (e.dimension_type !== "overall_level" ? ' · มิติ' + ({ skill: "สกิล", learning: "การเรียนรู้", achievement: "ความสำเร็จ" }[e.dimension_type] || e.dimension_type) : "") +
          '</div><div class="dash-tl-time">+' + fmtN(e.delta_exp) + " EXP · " + fmtDT(e.created_at) + "</div></div>"
        ).join("") + "</div>"
        : '<div class="empty">ยังไม่มีกิจกรรม — ทำเควสแรกให้ผ่านสิ!</div>') +
    "</div>";

  el.innerHTML =
    '<div class="dash-shell">' +
      heroHtml +
      genPreviewBannerHtml() +
      middleHtml +
      '<section class="dash-bottom">' + questsHtml + timelineHtml + "</section>" +
    "</div>";
  bindFocusToggles(el, prefMap, () => ROUTES.dashboard(el));
  bindGenPreviewControls(el);
};

const questFilter = { type: null, mine: false, domain: null };

ROUTES.quests = async (el) => {
  document.title = "ศูนย์เควส — LEVEL UP";
  const params = new URLSearchParams();
  if (questFilter.type) params.set("type", questFilter.type);
  if (questFilter.mine) params.set("filter", "created");
  if (questFilter.domain) params.set("domain", questFilter.domain);
  const quests = await api(withGenPreview("/quests" + (params.toString() ? "?" + params.toString() : "")));
  const chips = ['<button class="chip' + (!questFilter.type && !questFilter.mine ? " active" : "") + '" data-t="">ทั้งหมด</button>']
    .concat(Object.keys(QUEST_TYPE_LABEL).map((t) =>
      '<button class="chip' + (questFilter.type === t ? " active" : "") + '" data-t="' + t + '">' + QUEST_TYPE_LABEL[t] + "</button>"))
    .concat(['<button class="chip' + (questFilter.mine ? " active" : "") + '" data-mine="1">เควสที่ฉันสร้าง</button>']);
  const gen = me && me.generation;
  const genBadge = gen ? '<span class="badge b-dom" style="font-size:.82rem;padding:9px 16px">GEN ' + gen.gen + " · " + esc(gen.label) + "</span>" : "";
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">ศูนย์เควส</h1>' +
    '<p class="page-sub">จำแนก 3 มิติ: ระยะเวลา × โดเมนความรู้ × ความยาก — รางวัลคือ EXP เท่านั้น (ไม่มี XEN)</p></div>' +
    '<div class="page-actions">' + genBadge + '<a class="btn btn-primary" href="#/quest-create">+ สร้างเควสใหม่</a></div></div>' +
    genPreviewBannerHtml() +
    '<div class="chip-row" id="questChips">' + chips.join("") + "</div>" +
    '<div class="feed-bar" style="margin-top:12px"><small class="muted" style="flex:none">โดเมนความรู้</small>' +
    '<select id="domainSel" class="feed-type-sel"><option value="">ทั้งหมด</option>' +
    Object.keys(DOMAIN_LABEL).map((d) =>
      '<option value="' + d + '"' + (questFilter.domain === d ? " selected" : "") + ">" + DOMAIN_LABEL[d] + "</option>").join("") +
    "</select></div>" +
    '<div class="item-rows">' +
    (quests.length
      ? quests.map((q) =>
        '<a class="item-row" href="#/quest/' + q.id + '" style="text-decoration:none;color:inherit">' +
        '<div class="item-main"><div class="item-title">' + esc(q.title) + "</div>" +
        '<div class="item-sub">' + QUEST_TYPE_LABEL[q.type] + " · " + DIFF_LABEL[q.difficulty] + " · " + verifyLabel(q.verification) +
        " · โดย " + esc(q.creator_name) + "</div>" +
        '<div style="margin-top:8px">' + questChips(q) + "</div></div>" +
        '<div class="item-side">' + (q.my_submission ? attemptBadge(q.my_submission.status) + "<br>" : "") +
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
  const domainSel = el.querySelector("#domainSel");
  if (domainSel) {
    domainSel.addEventListener("change", () => {
      questFilter.domain = domainSel.value || null;
      ROUTES.quests(el);
    });
  }
  bindGenPreviewControls(el);
};

ROUTES.quest = async (el, id) => {
  const data = await api("/quests/" + id);
  const q = data.quest;
  document.title = q.title + " — LEVEL UP";
  const a = data.my_submission;
  const verifyHint = {
    self_check: "เควสง่าย — กดยืนยันด้วยตัวเอง (self-check) ได้เลย ไม่ต้องรอใครตรวจ",
    manual_review: "เควสกลาง/ยาก — ส่งหลักฐานแล้วรอผู้สร้างเควสหรือแอดมินตรวจ (ผู้ทำเควสอนุมัติตัวเองไม่ได้) AI ช่วยประเมินหลักฐานเป็นคำแนะนำผู้ตรวจเท่านั้น",
  }[verifyLabelKey(q.verification)];
  let mySection = "";
  if (!a || a.status === "rejected") {
    mySection =
      (a && a.status === "rejected"
        ? '<div class="ai-note warn" style="margin-bottom:14px"><b>ครั้งก่อนไม่ผ่าน:</b> ' + esc(a.note) + "</div>"
        : "") +
      '<button class="btn btn-primary" id="joinBtn">รับเควสนี้</button>';
  } else if (a.status === "in_progress") {
    mySection =
      '<div class="field"><label>หลักฐานการทำเควส</label><textarea id="evidence" placeholder="เล่าว่าคุณทำอะไร ใช้เวลาเท่าไหร่ ได้อะไรกลับมา (เควสยืนยันตัวเองใส่คร่าว ๆ ก็ได้)"></textarea></div>' +
      '<div class="inline-actions"><button class="btn btn-primary" id="submitBtn">ส่งผลงาน</button>' +
      '<button class="btn btn-ghost" id="abandonBtn">ยกเลิกเควส</button></div>';
  } else if (a.status === "submitted") {
    mySection = '<div class="ai-note"><b>สถานะ: รอตรวจ</b><br>' + esc(a.note) + "<br>ส่งแล้วเมื่อ " + fmtDT(a.submitted_at) + "</div>";
  } else {
    mySection = '<div class="ai-note ok" ><b>ผ่านแล้ว! +' + q.exp_reward + " EXP</b><br>" + esc(a.note) + "<br>ตัดสินเมื่อ " + fmtDT(a.decided_at) + "</div>";
  }
  const pendingSection = data.is_owner && data.pending.length
    ? '<div class="panel"><div class="panel-title">รอตรวจ ' + data.pending.length + " รายการ</div><div class='item-rows'>" +
      data.pending.map((p) =>
        '<div class="item-row" style="align-items:flex-start"><div class="item-main">' +
        '<div class="item-title">' + esc(p.display_name) + ' <small class="muted">@' + esc(p.username) + "</small></div>" +
        '<div class="evidence-box" style="margin-top:8px">' + esc(p.evidence || "-") + "</div>" +
        '<div class="ai-note" style="margin-top:8px">' + esc(p.ai_advice || "") + "</div>" +
        '<div class="field" style="margin:10px 0 0"><input type="text" placeholder="โน้ตการตรวจ (ไม่บังคับ)" data-note="' + p.id + '"></div>' +
        '<div class="inline-actions" style="margin-top:10px">' +
        '<button class="btn btn-primary btn-sm" data-approve="' + p.id + '">อนุมัติ (+' + q.exp_reward + " EXP)</button>" +
        '<button class="btn btn-ghost btn-sm" data-reject="' + p.id + '">ปฏิเสธ</button></div>' +
        "</div></div>"
      ).join("") + "</div></div>"
    : "";
  el.innerHTML =
    '<div class="page-head"><div><a class="small backlink" href="#/quests">← กลับศูนย์เควส</a>' +
    '<h1 class="page-title" style="margin-top:6px">' + esc(q.title) + "</h1></div></div>" +
    '<div class="grid-2"><div class="panel">' +
    '<div style="margin-bottom:14px">' + questChips(q) + "</div>" +
    '<p style="line-height:1.8">' + esc(q.description || "ไม่มีรายละเอียดเพิ่มเติม") + "</p>" +
    '<hr class="divider"><div class="kv"><span>ประเภท</span><b>' + QUEST_TYPE_LABEL[q.type] + "</b></div>" +
    '<div class="kv"><span>โครงสร้าง</span><b>' + (QUEST_STRUCTURE_LABEL[q.structure] || "เควสรอย") + "</b></div>" +
    '<div class="kv"><span>ระยะเวลา (duration_type)</span><b>' + (QUEST_DURATION_LABEL[q.duration_type] || q.duration_type) + "</b></div>" +
    '<div class="kv"><span>โดเมนความรู้ (dev_domain)</span><b>' + (DOMAIN_LABEL[q.dev_domain] || q.dev_domain) + "</b></div>" +
    '<div class="kv"><span>การยืนยัน</span><b>' + verifyLabel(q.verification) + "</b></div>" +
    '<div class="kv"><span>ช่วงอายุ</span><b>' + (q.min_age || q.max_age < 120 ? q.min_age + " - " + (q.max_age >= 120 ? "ไม่จำกัด" : q.max_age) + " ปี" : "ทุกช่วงวัย") + "</b></div>" +
    '<div class="kv"><span>สร้างโดย</span><b>' + esc(data.creator_name) + "</b></div>" +
    '<div class="kv"><span>สร้างเมื่อ</span><b>' + fmtDT(q.created_at) + "</b></div>" +
    '<div class="ai-note" style="margin-top:16px">' + verifyHint + "</div>" +
    '<div class="ai-note" style="margin-top:10px"><b>กติกาเศรษฐกิจ:</b> เควสให้ EXP เท่านั้น — ไม่มีรางวัล XEN จากเควสไม่ว่ากรณีใด</div></div>' +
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
        if (r.submission.status === "approved") {
          let msg = "ผ่านแล้ว! +" + r.exp_gained + " EXP";
          if (r.exp_result && r.exp_result.gained_levels > 0) msg += " · เลเวลอัปเป็น " + r.exp_result.level + "!";
          toast(msg);
        } else {
          toast("ส่งหลักฐานแล้ว รอผู้สร้างเควสหรือแอดมินตรวจ" + (r.ai_advice ? " · " + r.ai_advice : ""));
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
      const submissionId = btn.dataset.approve || btn.dataset.reject;
      const noteInput = el.querySelector('[data-note="' + submissionId + '"]');
      try {
        await api("/quest-submissions/" + submissionId + "/decision", {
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
    easy: "ง่าย · ได้ 50 EXP · ผู้ทำยืนยันด้วยตนเอง (self-check)",
    medium: "กลาง · ได้ 100 EXP · ส่งหลักฐานรอผู้สร้างเควส/แอดมินตรวจ (manual review)",
    hard: "ยาก · ได้ 200 EXP · ตรวจโดยผู้สร้างเควส/แอดมินเท่านั้น ผู้ทำเควสอนุมัติตัวเองไม่ได้",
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
    '<div class="grid-3">' +
    '<div class="field"><label>โครงสร้างเควส</label><select id="structure">' +
    Object.keys(QUEST_STRUCTURE_LABEL).map((s) => '<option value="' + s + '">' + QUEST_STRUCTURE_LABEL[s] + "</option>").join("") +
    "</select></div>" +
    '<div class="field"><label>ระยะเวลา</label><select id="duration">' +
    Object.keys(QUEST_DURATION_LABEL).map((d) => '<option value="' + d + '">' + QUEST_DURATION_LABEL[d] + "</option>").join("") +
    "</select></div>" +
    '<div class="field"><label>โดเมนความรู้</label><select id="domain">' +
    Object.keys(DOMAIN_LABEL).map((d) => '<option value="' + d + '"' + (d === "life" ? " selected" : "") + ">" + DOMAIN_LABEL[d] + "</option>").join("") +
    "</select></div></div>" +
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
          structure: el.querySelector("#structure").value,
          duration: el.querySelector("#duration").value,
          domain: el.querySelector("#domain").value,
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
  const prefMap = prefMapFrom(data.preferences);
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
        note = '<small class="ok-note">✓ ปลดล็อกแล้ว</small>';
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
        '<small class="muted">' + (note || "Tier " + s.tier) + "</small>" +
        '<div class="node-focus-row">' + focusToggleHtml(s.category, prefMap) + "</div>" + action + "</div>";
    }).join("");
    return '<div class="skill-col"><h4>' + SKILL_CATEGORY_LABEL[cat] + "</h4>" + nodes + "</div>";
  }).join("");
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">ต้นไม้สกิล</h1>' +
    '<p class="page-sub">7 สายสกิล 21 สกิล ปลดล็อกทีละขั้นด้วยแต้มสกิลที่ได้จากการอัปเลเวล — กด Focus ON/OFF เพื่อจัดลำดับเควสที่แนะนำ</p></div>' +
    '<div class="page-actions"><span class="badge b-evidence" style="font-size:.9rem;padding:8px 18px">แต้มสกิล: ' + u.skill_points + " · เลเวล " + u.level + "</span></div></div>" +
    '<div class="panel dim-panel"><div class="dim-head"><span class="dim-icon">🌳</span><b>' + DIMENSION_INFO.skill.label + "</b></div>" +
    dimBarHtml(data.dimension) +
    '<p class="hint" style="margin-top:10px">EXP ของมิติสกิลมาจากเควสประเภท ทักษะ ที่ผ่านการตรวจ — แยกจาก XEN สมบูรณ์ (ปลดล็อกสกิลใช้แต้มสกิลจากการอัปเลเวล ไม่ใช้ XEN)</p></div>' +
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
  bindFocusToggles(el, prefMap, () => ROUTES.skills(el));
};

ROUTES.profile = async (el) => {
  document.title = "โปรไฟล์ — LEVEL UP";
  await refreshMe();
  const u = me.user;
  const [progress, skills, rewards] = await Promise.all([api("/me/progress"), api("/skills"), api("/rewards")]);
  const mySkills = skills.skills.filter((s) => s.unlocked);
  const earned = rewards.rewards.filter((r) => r.earned_at);
  const titlesOwned = earned.filter((r) => r.reward_type === "title");
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">โปรไฟล์ตัวละคร</h1>' +
    '<p class="page-sub">ความก้าวหน้าทั้งหมดของคุณ อยู่ในระบบเดียวกัน — 4 มิติ ใต้โปรไฟล์เดียว</p></div>' +
    '<div class="page-actions">' + genPreviewControlHtml() + '<a class="btn btn-ghost" href="#/settings">แก้ไขข้อมูล</a></div></div>' +
    genPreviewBannerHtml() +
    '<div class="panel dash-hero">' +
    '<div class="dash-id">' + avatarHtml(u.display_name, u.avatar_url) +
    '<div><div class="dash-name">' + esc(u.display_name) + (u.verified ? ' <i class="v-tick big" title="ยืนยันตัวตนแล้ว">✓</i>' : "") + "</div>" +
    '<div class="dash-sub">@' + esc(u.username) + (u.active_title ? ' · <span class="title-chip">👑 ' + esc(u.active_title.name) + "</span>" : "") + (u.role === "admin" ? " · แอดมิน" : "") + "</div>" +
    '<div class="dash-sub muted">ร่วมผจญภัยเมื่อ ' + fmtDT(u.created_at) + "</div></div></div>" +
    '<div class="dash-mid"><div class="dash-level"><small>OVERALL LV</small><b>' + u.level + "</b></div>" +
    '<div class="dash-exp">' + dimBarHtml({ exp: u.exp, level: u.level, next_level_exp: me.next_level_exp }) + "</div></div>" +
    '<div class="dash-side">' +
    '<div class="xen-pill big">◈ ' + xenHtml(u.xen) + "</div>" +
    '<div class="stat-mini"><span>แต้มสกิล</span><b>' + u.skill_points + "</b></div>" +
    '<div class="stat-mini"><span>อันดับทั่วโลก</span><b>#' + me.global_rank + "</b></div>" +
    "</div></div>" +
    '<h2 class="dash-sec">4 มิติความก้าวหน้า</h2>' +
    '<div class="dim-grid">' +
    DIMENSION_ORDER.map((k) => dimensionCardHtml(k, progress.dimensions[k], progress.extra[k], u)).join("") +
    "</div>" +
    '<div class="grid-2" style="margin-top:18px">' +
    '<div class="panel"><div class="panel-title">สกิลของฉัน (' + mySkills.length + "/21)</div><div class='chip-row'>" +
    (mySkills.length
      ? mySkills.map((s) => '<span class="chip active" style="cursor:default">' + esc(s.name) + "</span>").join("")
      : '<div class="empty">ยังไม่มีสกิล ไปปลดล็อกที่ต้นไม้สกิลกัน!</div>') +
    '</div><a class="btn btn-ghost btn-sm" href="#/skills">ไปต้นไม้สกิล</a></div>' +
    '<div class="panel"><div class="panel-title">รางวัลที่ได้รับ (' + earned.length + "/" + rewards.rewards.length + ")</div><div class='ach-grid'>" +
    (earned.length
      ? earned.slice(0, 8).map((r) =>
        '<div class="ach-card earned"><b>' + (r.reward_type === "badge" ? (r.icon_url || "🎖️") + " " : r.reward_type === "title" ? "👑 " : "🏆 ") + esc(r.name) +
        "</b><small>" + esc(r.description) + "</small><div class='ach-when'>" + (REWARD_TYPE_LABEL[r.reward_type] || "") + " · ได้รับเมื่อ " + fmtDT(r.earned_at) + "</div></div>"
      ).join("") + (earned.length > 8 ? '<a class="btn btn-ghost btn-sm" href="#/achievements" style="grid-column:1/-1;justify-self:start">ดูทั้งหมด ' + earned.length + " รางวัล →</a>" : "")
      : '<div class="empty">ยังไม่มีรางวัล ทำเควสแรกให้ผ่านสิ!</div>') +
    "</div>" + (titlesOwned.length ? '<div class="chip-row" style="margin-top:12px"><small class="muted" style="align-self:center">ยศที่มี:</small>' +
      titlesOwned.map((t) => '<span class="chip' + (rewards.active_title_id === t.id ? " active" : "") + '" style="cursor:default">👑 ' + esc(t.name) + "</span>").join("") + "</div>" : "") +
    "</div></div>";
  bindGenPreviewControls(el);
};

ROUTES.companion = async (el) => {
  document.title = "Nova AI คอมพาเนียน — LEVEL UP";
  const history = await api("/companion");
  const quickQs = ["แนะนำเควสหน่อย", "สกิลไหนปลดล็อกได้บ้าง", "ทำยังไงให้มี XEN", "อยากขายคอร์สต้องทำยังไง", "กติกาการยืนยันเควส"];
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
    '<div class="stat-mini"><span>' + CURRENCY + '</span><b>◈ ' + fmtN(u.xen) + "</b></div>" +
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

const cs = { section: "feed", feed: "foryou", type: "", forum: "all", page: 1, posts: [], more: false, editing: null, openComments: null, draft: null, groupDomain: null, openGroup: null };

function freshDraft() {
  return { type: "general", title: "", content: "", category: "life", tags: "", media_url: "", poll_options: "", visibility: "public" };
}

function collectDraft() {
  const mainEl = document.getElementById("cMain");
  if (!mainEl || !mainEl.querySelector("#cpTitle")) return;
  const d = cs.draft || freshDraft();
  d.title = mainEl.querySelector("#cpTitle").value;
  d.content = mainEl.querySelector("#cpContent").value;
  d.category = mainEl.querySelector("#cpCategory").value;
  d.tags = mainEl.querySelector("#cpTags").value;
  d.media_url = mainEl.querySelector("#cpMedia").value;
  d.visibility = mainEl.querySelector("#cpVisibility").value;
  const pollEl = mainEl.querySelector("#cpPoll");
  if (pollEl) d.poll_options = pollEl.value;
  cs.draft = d;
}

function communityNavHtml() {
  return COMMUNITY_SECTIONS.map((s) =>
    '<button class="c-nav-btn' + (cs.section === s[0] ? " active" : "") + '" data-cact="section" data-section="' + s[0] + '">' +
    '<span class="cn-emoji">' + s[2] + '</span><span>' + s[1] + "</span></button>"
  ).join("");
}

function updateCommunityNav() {
  const navEl = document.getElementById("cNav");
  if (navEl) navEl.innerHTML = communityNavHtml();
}

function createPanelHtml(d) {
  const titleReq = POST_TITLE_REQUIRED.includes(d.type);
  return '<div class="panel create-post" id="createPanel">' +
    '<div class="panel-title">' + (cs.editing ? "✏️ แก้ไขโพสต์ #" + cs.editing : "✨ สร้างโพสต์") + "</div>" +
    '<div class="type-chips">' + CREATE_TYPES.map((t) =>
      '<button type="button" class="type-chip' + (d.type === t[0] ? " active" : "") + '" data-cact="typeselect" data-type="' + t[0] + '">' + t[2] + " " + t[1] + "</button>").join("") + "</div>" +
    '<div class="field"><label>หัวข้อ' + (titleReq ? " (จำเป็น)" : " (ไม่บังคับ)") + '</label><input type="text" id="cpTitle" maxlength="160" value="' + esc(d.title) + '" placeholder="' + (TITLE_PLACEHOLDER[d.type] || "ตั้งหัวข้อให้โดดใจ") + '"></div>' +
    '<div class="field"><label>เนื้อหา</label><textarea id="cpContent" rows="4" maxlength="2000" placeholder="เล่าเรื่องราว ความคิดเห็น หรือประสบการณ์ของคุณ...">' + esc(d.content) + "</textarea></div>" +
    '<div class="field"><label>หมวดหมู่</label><select id="cpCategory">' + Object.keys(CATEGORY_LABEL).map((c) =>
      '<option value="' + c + '"' + (d.category === c ? " selected" : "") + ">" + CATEGORY_LABEL[c] + "</option>").join("") + "</select></div>" +
    '<div class="field"><label>แท็ก (ไม่บังคับ)</label><input type="text" id="cpTags" maxlength="150" value="' + esc(d.tags) + '" placeholder="คั่นด้วยลูกน้ำ เช่น reading,code"></div>' +
    '<div class="field"><label>ลิงก์รูปหรือวิดีโอ (ไม่บังคับ)</label><input type="text" id="cpMedia" maxlength="500" value="' + esc(d.media_url) + '" placeholder="https://..."></div>' +
    '<div class="field"><label>ใครเห็นโพสต์นี้ได้บ้าง</label><select id="cpVisibility">' + Object.keys(VISIBILITY_LABEL).map((v) =>
      '<option value="' + v + '"' + (d.visibility === v ? " selected" : "") + ">" + VISIBILITY_LABEL[v] + "</option>").join("") + "</select></div>" +
    (d.type === "poll" ? '<div class="field"><label>ตัวเลือกโพลล์ (1 บรรทัด = 1 ตัวเลือก)</label><textarea id="cpPoll" rows="4" maxlength="500" placeholder="เช้าตรู่&#10;ช่วงพักกลางวัน&#10;ก่อนนอน">' + esc(d.poll_options) + "</textarea></div>" : "") +
    '<div class="inline-actions" style="margin-top:16px">' +
    '<button class="btn btn-primary" data-cact="create">' + (cs.editing ? "บันทึกการแก้ไข" : "โพสต์เลย!") + "</button>" +
    (cs.editing ? '<button class="btn btn-ghost" data-cact="canceledit">ยกเลิก</button>' : "") +
    "</div></div>";
}

function feedBarHtml() {
  return '<div class="feed-bar"><div class="feed-tabs">' +
    FEED_FILTERS.map((f) =>
      '<button class="feed-tab' + (cs.feed === f[0] ? " active" : "") + '" data-cact="feed" data-feed="' + f[0] + '">' + f[1] + "</button>").join("") +
    '</div><select id="feedType" class="feed-type-sel">' +
    '<option value="">ทุกประเภท</option>' +
    CREATE_TYPES.map((t) => '<option value="' + t[0] + '"' + (cs.type === t[0] ? " selected" : "") + ">" + t[2] + " " + t[1] + "</option>").join("") +
    "</select></div>";
}

function skeletonHtml(n) {
  let out = "";
  for (let i = 0; i < n; i++) {
    out += '<div class="post-card"><div class="skel-row" style="width:38%"></div><div class="skel-row" style="width:92%"></div><div class="skel-row" style="width:70%;margin-bottom:0"></div></div>';
  }
  return out;
}

function pollHtml(p) {
  if (p.type !== "poll" || !p.poll_options.length) return "";
  const counts = p.poll_counts || {};
  const total = Object.keys(counts).reduce((a, k) => a + Number(counts[k]), 0);
  const rows = p.poll_options.map((opt, i) => {
    const c = Number(counts[String(i)] || 0);
    const pct = total ? Math.round((c / total) * 100) : 0;
    const inner = '<span class="fill" style="width:' + pct + '%"></span><span class="txt"><span>' + esc(opt) + '</span><span class="muted">' + pct + "%</span></span>";
    return p.my_poll_vote === null
      ? '<button class="poll-opt" data-cact="pollopt" data-post="' + p.id + '" data-option="' + i + '">' + inner + "</button>"
      : '<div class="poll-opt' + (p.my_poll_vote === i ? " mine" : "") + '">' + inner + "</div>";
  }).join("");
  return '<div class="poll-box"><small class="muted">' +
    (p.my_poll_vote === null ? "เลือกโหวตได้ 1 ตัวเลือก" : "คุณโหวตแล้ว · ทั้งหมด " + total + " โหวต") +
    "</small>" + rows + "</div>";
}

function commentInputHtml(pid) {
  return '<div class="chat-input-row" style="margin-top:10px"><input type="text" id="ci-' + pid + '" placeholder="เขียนคอมเมนต์..." maxlength="300">' +
    '<button class="btn btn-primary btn-sm" data-cact="send" data-post="' + pid + '">ส่ง</button></div>';
}

function commentTreeHtml(comments, parentId, depth) {
  return comments
    .filter((c) => (c.parent_id || 0) === (parentId || 0))
    .map((c) =>
      '<div class="comment' + (depth > 0 ? " nested" : "") + '" data-comment="' + c.id + '">' +
      '<div class="comment-head"><b>' + esc(c.display_name) + '</b><small class="muted">LV ' + c.level + " · " + fmtDT(c.created_at) + "</small></div>" +
      '<div class="comment-text">' + esc(c.content) + "</div>" +
      '<button class="ca-link" data-cact="reply" data-comment="' + c.id + '" data-post="' + c.post_id + '">ตอบกลับ</button>' +
      '<div class="reply-box" id="rb-' + c.id + '" hidden><div class="chat-input-row" style="margin-top:8px"><input type="text" id="ri-' + c.id + '" maxlength="300" placeholder="ตอบกลับ ' + esc(c.display_name) + '..."><button class="btn btn-primary btn-sm" data-cact="sendreply" data-comment="' + c.id + '" data-post="' + c.post_id + '">ส่ง</button></div></div>' +
      commentTreeHtml(comments, c.id, depth + 1) +
      "</div>"
    ).join("");
}

function postCardHtml(p, comments) {
  const mine = me && p.user_id === me.user.id;
  const zoneOpen = comments != null;
  const chips =
    '<div class="post-chips">' +
    '<span class="ptype-chip">' + (POST_TYPE_EMOJI[p.type] || "📝") + " " + (POST_TYPE_LABEL[p.type] || p.type) + "</span>" +
    '<span class="cat-chip">' + (CATEGORY_LABEL[p.category] || p.category) + "</span>" +
    (p.pinned ? '<span class="pin-chip">📌 ปักหมุด</span>' : "") +
    (p.visibility !== "public" ? '<span class="vis-chip">🔒 ' + (VISIBILITY_LABEL[p.visibility] || p.visibility) + "</span>" : "") +
    "</div>";
  const head =
    '<div class="post-head">' + avatarHtml(p.display_name) +
    "<div><b>" + esc(p.display_name) + '</b><br><small>LV ' + p.level + " · " + fmtDT(p.created_at) + (p.edited_at ? " · แก้ไขแล้ว" : "") + "</small></div>" +
    '<div class="post-head-side">' +
    (mine
      ? '<button class="ca-link" data-cact="edit" data-post="' + p.id + '">แก้ไข</button>' +
        '<button class="ca-link danger" data-cact="del" data-post="' + p.id + '">ลบ</button>'
      : p.following_author
        ? ""
        : '<button class="btn btn-ghost btn-sm" data-cact="follow" data-user="' + p.user_id + '" data-post="' + p.id + '">+ ติดตาม</button>') +
    "</div></div>";
  const mediaHtml = p.media_url
    ? (p.type === "video" || /\.(mp4|webm|ogv|mov)(\?|#|$)/i.test(p.media_url)
      ? '<div class="post-media"><video src="' + esc(p.media_url) + '" controls playsinline preload="metadata"></video></div>'
      : '<div class="post-media"><img src="' + esc(p.media_url) + '" alt="สื่อประกอบโพสต์" loading="lazy"></div>')
    : "";
  const tagHtml = p.tags && p.tags.length
    ? '<div class="post-tags">' + p.tags.map((t) => '<span class="tag-chip">#' + esc(t) + "</span>").join("") + "</div>"
    : "";
  const reactBar =
    '<div class="react-bar">' + REACTIONS.map((r) =>
      '<button class="react-btn' + (p.my_reaction === r.k ? " mine" : "") + '" data-cact="react" data-post="' + p.id + '" data-rtype="' + r.k + '" title="' + r.l + '">' +
      r.e + '<span>' + (p.reaction_counts[r.k] || 0) + "</span></button>").join("") + "</div>";
  const voteHtml = VOTE_TYPES.includes(p.type)
    ? '<div class="vote-box">' +
      '<button class="vote-btn up' + (p.my_vote === 1 ? " mine" : "") + '" data-cact="vote" data-post="' + p.id + '" data-value="1" title="เห็นด้วย">▲</button>' +
      "<b>" + (p.upvotes - p.downvotes) + "</b>" +
      '<button class="vote-btn down' + (p.my_vote === -1 ? " mine" : "") + '" data-cact="vote" data-post="' + p.id + '" data-value="-1" title="ไม่เห็นด้วย">▼</button></div>'
    : "";
  const actions =
    '<div class="post-actions">' + reactBar +
    '<button class="pa-btn" data-cact="comment" data-post="' + p.id + '">💬 ' + p.comment_count + "</button>" +
    voteHtml +
    '<button class="pa-btn' + (p.my_bookmark ? " saved" : "") + '" data-cact="bookmark" data-post="' + p.id + '" title="เก็บโพสต์">🔖 เก็บ</button>' +
    '<button class="pa-btn" data-cact="share" data-post="' + p.id + '" title="แชร์">🔗 แชร์</button></div>';
  const zone =
    '<div class="comments-zone" data-postzone="' + p.id + '"' + (zoneOpen ? "" : " hidden") + ">" +
    (zoneOpen ? commentTreeHtml(comments, null, 0) + commentInputHtml(p.id) : "") + "</div>";
  return '<div class="post-card" data-post="' + p.id + '">' + chips + head +
    (p.title ? '<h4 class="post-title">' + esc(p.title) + "</h4>" : "") +
    '<div class="post-body">' + esc(p.content) + "</div>" +
    mediaHtml + pollHtml(p) + tagHtml + actions + zone + "</div>";
}

function placeholderHtml(key) {
  const map = {
    showcase: { icon: "🏆", title: "Showcase ผลงาน", desc: "พื้นที่จัดแสดงความสำเร็จส่วนตัว — ดึงเควสที่ผ่าน สกิลที่ปลดล็อก ความสำเร็จ และผลงานจากบัญชีจริงของคุณมาจัดแสดง โดยคุณเลือกเองว่าจะแชร์อะไร", hint: "จะเปิดในเฟส 3 พร้อมผูกกับระบบเควส ต้นไม้สกิล และความสำเร็จที่มีอยู่แล้ว", cta: "" },
    challenges: { icon: "⚔️", title: "ชาเลนจ์ชุมชน", desc: "กิจกรรมแข่งขันรายสัปดาห์ รายเดือน และเป้าหมายกลุ่ม — ผูกกับระบบเควสเดิมของ LEVEL UP พร้อมการอนุมัติแบบเดียวกัน", hint: "จะเปิดในเฟส 3 อย่าลืมสะสม EXP จากเควสไปพลาง ๆ นะ", cta: "" },
  };
  const m = map[key] || { icon: "🚧", title: "เร็ว ๆ นี้", desc: "", hint: "", cta: "" };
  return '<div class="panel"><div class="ph-box">' +
    '<div class="ph-icon">' + m.icon + "</div>" +
    '<h3 class="ph-title">' + m.title + "</h3>" +
    '<p class="ph-desc">' + m.desc + "</p>" +
    '<div class="ai-note">' + m.hint + "</div>" +
    (m.cta ? '<button class="btn btn-primary" data-cact="section" data-section="feed" style="margin-top:14px">' + m.cta + "</button>" : "") +
    "</div></div>";
}

function renderFeedRows() {
  const rowsEl = document.getElementById("feedRows");
  if (!rowsEl) return;
  rowsEl.innerHTML = cs.posts.length
    ? cs.posts.map((p) => postCardHtml(p)).join("") +
      (cs.more ? '<button class="btn btn-ghost load-more" data-cact="more">โหลดโพสต์เพิ่ม</button>' : "")
    : '<div class="empty">ยังไม่มีโพสต์ในฟีดนี้ เป็นคนแรกที่แชร์เรื่องราวสิ</div>';
}

async function fetchFeed(append) {
  const rowsEl = document.getElementById("feedRows");
  if (!rowsEl) return;
  if (!append) {
    cs.page = 1;
    cs.posts = [];
    rowsEl.innerHTML = skeletonHtml(3);
  }
  const params = new URLSearchParams({ feed: cs.feed, page: String(cs.page), limit: "10" });
  if (cs.type) params.set("type", cs.type);
  const rows = await api("/posts?" + params.toString());
  cs.posts = append ? cs.posts.concat(rows) : rows;
  cs.more = rows.length >= 10;
  renderFeedRows();
  if (cs.openComments && cs.posts.some((p) => p.id === cs.openComments)) {
    await hydrateComments(cs.openComments);
  }
}

async function renderFeedMain() {
  const mainEl = document.getElementById("cMain");
  if (!mainEl) return;
  const d = cs.draft || (cs.draft = freshDraft());
  mainEl.innerHTML = createPanelHtml(d) + feedBarHtml() + '<div class="item-rows" id="feedRows">' + skeletonHtml(3) + "</div>";
  const typeSel = mainEl.querySelector("#feedType");
  if (typeSel) typeSel.addEventListener("change", () => { cs.type = typeSel.value; fetchFeed(false); });
  await fetchFeed(false);
}

async function renderDiscoverMain() {
  const mainEl = document.getElementById("cMain");
  if (!mainEl) return;
  const [overview, follows, friends] = await Promise.all([
    api("/community/overview"),
    api("/follows"),
    api("/friends"),
  ]);
  const trendCard = (t) => {
    const text = String(t.title || t.content || "").slice(0, 80);
    return '<button class="trend-card" data-cact="jumpto" data-post="' + t.id + '">' +
      '<span class="tc-chip">' + (POST_TYPE_EMOJI[t.type] || "📝") + " " + (POST_TYPE_LABEL[t.type] || t.type) + "</span>" +
      "<b>" + esc(text) + "</b>" +
      '<small class="muted">โดย ' + esc(t.display_name) + " · ❤ " + t.reactions_total + " · 💬 " + t.comments_total + "</small>" +
      "</button>";
  };
  const memberRow = (u) =>
    '<div class="side-item">' + avatarHtml(u.display_name) +
    '<div class="si-main"><b>' + esc(u.display_name) + '</b><small class="muted">@' + esc(u.username) + " · LV " + u.level + "</small></div>" +
    (u.following_by_me
      ? '<span class="badge s-approved">กำลังติดตาม</span>'
      : '<button class="btn btn-primary btn-sm" data-cact="follow" data-user="' + u.id + '">+ ติดตาม</button>') +
    "</div>";
  const followRow = (u) =>
    '<div class="side-item">' + avatarHtml(u.display_name) +
    '<div class="si-main"><b>' + esc(u.display_name) + '</b><small class="muted">@' + esc(u.username) + " · LV " + u.level + "</small></div>" +
    '<button class="btn btn-ghost btn-sm" data-cact="unfollow" data-user="' + u.id + '">เลิกติดตาม</button>' +
    "</div>";
  const topRow = (u, i) =>
    '<div class="side-item"><span class="medal medal-' + (i + 1) + '">' + (i + 1) + "</span>" +
    '<div class="si-main"><b>' + esc(u.display_name) + '</b><small class="muted">LV ' + u.level + " · " + fmtN(u.exp) + " EXP</small></div>" +
    "</div>";
  const requestRow = (u, accept) =>
    '<div class="side-item">' + avatarHtml(u.display_name) +
    '<div class="si-main"><b>' + esc(u.display_name) + '</b><small class="muted">@' + esc(u.username) + " · LV " + u.level + "</small></div>" +
    (accept
      ? '<button class="btn btn-primary btn-sm" data-cact="accept" data-user="' + u.id + '">ตอบรับ</button>'
      : '<span class="badge s-submitted">รอตอบรับ</span>') +
    "</div>";
  mainEl.innerHTML =
    '<div class="panel"><div class="panel-title">🔍 ค้นหานักผจญภัยเพื่อติดตาม</div>' +
    '<div class="chat-input-row"><input type="text" id="userSearch" placeholder="พิมพ์ชื่อผู้ใช้...">' +
    '<button class="btn btn-primary" data-cact="search">ค้นหา</button></div>' +
    '<div class="item-rows" id="searchResult" style="margin-top:14px"></div></div>' +
    '<div class="discover-grid">' +
    '<div class="d-main">' +
    '<div class="panel"><div class="panel-title">🔥 เทรนด์ตอนนี้</div><div class="side-rows">' +
    (overview.trending.length
      ? overview.trending.map(trendCard).join("")
      : '<div class="empty" style="padding:18px">ยังไม่มีเรื่องเทรนด์ ไปโพสต์อะไรสนุก ๆ กันสิ</div>') +
    "</div></div>" +
    '<div class="panel"><div class="panel-title">🌱 นักผจญภัยใหม่</div><div class="side-rows">' +
    (overview.new_members.length
      ? overview.new_members.map(memberRow).join("")
      : '<div class="empty" style="padding:18px">ยังไม่มีสมาชิกใหม่</div>') +
    "</div></div>" +
    (friends.incoming.length
      ? '<div class="panel"><div class="panel-title">คำเชิญเป็นเพื่อน (' + friends.incoming.length + ')</div><div class="side-rows">' +
        friends.incoming.map((u) => requestRow(u, true)).join("") + "</div></div>"
      : "") +
    (friends.outgoing.length
      ? '<div class="panel"><div class="panel-title">คำเชิญที่ส่งไปแล้ว</div><div class="side-rows">' +
        friends.outgoing.map((u) => requestRow(u, false)).join("") + "</div></div>"
      : "") +
    "</div>" +
    '<div class="d-side">' +
    '<div class="panel"><div class="panel-title">👤 กำลังติดตาม (' + follows.length + ')</div><div class="side-rows">' +
    (follows.length
      ? follows.map(followRow).join("")
      : '<div class="empty" style="padding:18px">ยังไม่ได้ติดตามใครเลย ลองติดตามนักผจญภัยคนอื่นดูสิ</div>') +
    "</div></div>" +
    '<div class="panel"><div class="panel-title">🏆 Top นักผจญภัย</div><div class="side-rows">' +
    (overview.top_members.length
      ? overview.top_members.map(topRow).join("")
      : '<div class="empty" style="padding:18px">ยังไม่มีอันดับ</div>') +
    "</div></div>" +
    "</div></div>";
  const input = mainEl.querySelector("#userSearch");
  if (input) input.addEventListener("keydown", (e) => { if (e.key === "Enter") doMemberSearch(); });
}

async function doMemberSearch() {
  const input = document.getElementById("userSearch");
  const box = document.getElementById("searchResult");
  if (!input || !box) return;
  const q = input.value.trim();
  if (!q) { box.innerHTML = ""; return; }
  const users = await api("/users/search?q=" + encodeURIComponent(q));
  box.innerHTML = users.length
    ? users.map((u) => {
      let action = "";
      if (u.relation === "in_pending") action = '<button class="btn btn-primary btn-sm" data-cact="accept" data-user="' + u.id + '">ตอบรับคำเชิญ</button>';
      else if (u.relation === "out_pending") action = '<span class="badge s-submitted">รอตอบรับคำเชิญ</span>';
      else if (u.following_by_me) action = '<span class="badge s-approved">กำลังติดตาม</span>';
      else action = '<button class="btn btn-primary btn-sm" data-cact="follow" data-user="' + u.id + '">+ ติดตาม</button>';
      return '<div class="item-row">' + avatarHtml(u.display_name) +
        '<div class="item-main"><div class="item-title">' + esc(u.display_name) + "</div>" +
        '<div class="item-sub">@' + esc(u.username) + " · LV " + u.level + "</div></div>" +
        '<div class="item-side">' + action + "</div></div>";
    }).join("")
    : '<div class="empty">ไม่พบผู้ใช้ชื่อนี้</div>';
}

async function renderGroupsMain() {
  const mainEl = document.getElementById("cMain");
  if (!mainEl) return;
  const params = new URLSearchParams();
  if (cs.groupDomain) params.set("domain", cs.groupDomain);
  const groups = await api("/groups" + (params.toString() ? "?" + params.toString() : ""));
  const domainChips = ['<button class="chip' + (!cs.groupDomain ? " active" : "") + '" data-cact="gfilter" data-domain="">ทั้งหมด</button>']
    .concat(Object.keys(DOMAIN_LABEL).map((d) =>
      '<button class="chip' + (cs.groupDomain === d ? " active" : "") + '" data-cact="gfilter" data-domain="' + d + '">' + DOMAIN_LABEL[d] + "</button>"))
    .join("");
  mainEl.innerHTML =
    '<div class="panel"><div class="panel-title">👥 สร้างกลุ่มใหม่</div>' +
    '<div class="grid-2">' +
    '<div class="field"><label>ชื่อกลุ่ม</label><input type="text" id="groupName" maxlength="60" placeholder="เช่น กลุ่มฝึกอ่านหนังสือ"></div>' +
    '<div class="field"><label>โดเมนของกลุ่ม</label><select id="groupDomain">' +
    Object.keys(DOMAIN_LABEL).map((d) =>
      '<option value="' + d + '"' + (d === (cs.groupDomain || "life") ? " selected" : "") + ">" + DOMAIN_LABEL[d] + "</option>").join("") +
    "</select></div></div>" +
    '<div class="grid-2">' +
    '<div class="field"><label>การมองเห็น</label><select id="groupVisibility">' +
    Object.keys(GROUP_VISIBILITY_LABEL).map((v) => '<option value="' + v + '">' + GROUP_VISIBILITY_LABEL[v] + "</option>").join("") +
    "</select></div>" +
    '<div class="field"><label>คำอธิบาย</label><input type="text" id="groupDesc" maxlength="300" placeholder="กลุ่มนี้พูดคุยเรื่องอะไร"></div></div>' +
    '<button class="btn btn-primary" data-cact="creategroup">สร้างกลุ่ม</button></div>' +
    '<div class="group-filter"><div class="chip-row" id="groupDomainChips" style="margin:0">' + domainChips + "</div>" +
    '<small class="muted">กรองกลุ่มตามโดเมน</small></div>' +
    '<div class="item-rows" id="groupList">' +
    (groups.length
      ? groups.map((g) =>
        '<div class="item-row group-row" data-group-row="' + g.id + '"><div class="item-main">' +
        '<div class="item-title">' + esc(g.name) + ' <span class="badge b-dom">' + (DOMAIN_LABEL[g.domain] || g.domain) + "</span> " +
        '<span class="badge ' + (g.visibility === "private" ? "s-submitted" : "s-approved") + '">' + (GROUP_VISIBILITY_LABEL[g.visibility] || g.visibility) + "</span></div>" +
        '<div class="item-sub">' + esc(g.description || "ไม่มีคำอธิบาย") + " · สมาชิก <b>" + g.members + "</b> คน · โดย " + esc(g.creator_name || "-") + "</div></div>" +
        '<div class="item-side group-actions">' +
        '<button class="btn btn-ghost btn-sm" data-cact="gopen" data-group="' + g.id + '">เปิดกลุ่ม</button>' +
        '<button class="btn ' + (g.joined_by_me ? "btn-ghost" : "btn-primary") + ' btn-sm" data-cact="gjoin" data-group="' + g.id + '">' +
        (g.joined_by_me ? "ออกจากกลุ่ม" : "เข้าร่วม") + "</button></div></div>").join("")
      : '<div class="empty">ไม่พบกลุ่มในโดเมนนี้ — สร้างกลุ่มแรกกันเลย!</div>') +
    "</div>";
}

async function renderGroupView(mainEl, groupId) {
  let group = null;
  try {
    group = await api("/groups/" + groupId);
  } catch (err) {
    mainEl.innerHTML = '<div class="panel"><div class="empty">' + esc(err.message) + '</div>' +
      '<div class="inline-actions" style="margin-top:12px"><button class="btn btn-ghost btn-sm" data-cact="gback">← กลับกลุ่มทั้งหมด</button></div></div>';
    return;
  }
  let posts = [];
  let postsError = "";
  try {
    posts = await api("/groups/" + groupId + "/posts");
  } catch (err) {
    postsError = err.message;
  }
  cs.posts = posts;
  const canPost = !!group.joined_by_me;
  mainEl.innerHTML =
    '<div class="inline-actions" style="margin-bottom:12px"><button class="btn btn-ghost btn-sm" data-cact="gback">← กลับกลุ่มทั้งหมด</button></div>' +
    '<div class="panel group-detail-head">' +
    '<div class="post-chips"><span class="cat-chip">' + (DOMAIN_LABEL[group.domain] || group.domain) + "</span>" +
    '<span class="badge ' + (group.visibility === "private" ? "s-submitted" : "s-approved") + '">' + (GROUP_VISIBILITY_LABEL[group.visibility] || group.visibility) + "</span></div>" +
    '<h2 class="page-title" style="font-size:1.35rem">' + esc(group.name) + "</h2>" +
    '<p class="page-sub">' + esc(group.description || "กลุ่มสำหรับพูดคุยและแชร์ความรู้") + "</p>" +
    '<div class="group-meta">สมาชิก <b>' + group.members + '</b> คน · โดย ' + esc(group.creator_name || "-") + "</div>" +
    '<div class="inline-actions" style="margin-top:12px">' +
    '<button class="btn ' + (canPost ? "btn-ghost" : "btn-primary") + ' btn-sm" data-cact="gjoin" data-group="' + group.id + '">' +
    (canPost ? "ออกจากกลุ่ม" : "เข้าร่วมกลุ่ม") + "</button></div></div>" +
    (canPost
      ? '<div class="panel"><div class="panel-title">✍️ โพสต์ใหม่ในกลุ่มนี้</div>' +
        '<div class="field"><label>หัวข้อ (ไม่บังคับ)</label><input type="text" id="groupPostTitle" maxlength="160" placeholder="หัวข้อโพสต์"></div>' +
        '<div class="field"><label>เนื้อหา</label><textarea id="groupPostContent" rows="3" maxlength="2000" placeholder="แชร์คำถาม ความรู้ หรือผลงานกับสมาชิกในกลุ่ม..."></textarea></div>' +
        '<button class="btn btn-primary" data-cact="gpost" data-group="' + group.id + '">โพสต์ในกลุ่ม</button></div>'
      : '<div class="ai-note" style="margin-bottom:14px">เข้าร่วมกลุ่มก่อนเพื่อโพสต์และร่วมพูดคุย' + (group.visibility === "private" ? " (กลุ่มส่วนตัว)" : "") + "</div>") +
    '<div class="item-rows" id="groupPosts">' +
    (postsError
      ? '<div class="empty">' + esc(postsError) + "</div>"
      : posts.length
        ? posts.map((p) => postCardHtml(p)).join("")
        : '<div class="empty">ยังไม่มีโพสต์ในกลุ่มนี้ — เริ่มตั้งกระทู้แรกได้เลย!</div>') +
    "</div>";
}

function forumChipsHtml() {
  return '<div class="feed-bar"><div class="chip-row" style="margin:0">' +
    FORUM_FILTERS.map((f) =>
      '<button class="chip' + (cs.forum === f[0] ? " active" : "") + '" data-cact="forumfilter" data-filter="' + f[0] + '">' + f[1] + "</button>").join("") +
    '</div><small class="muted">กระทู้และคำถามจากทั้งชุมชน โหวต ▲▼ ช่วยคัดเรื่องที่น่าสนใจ</small></div>';
}

async function renderForumMain() {
  const mainEl = document.getElementById("cMain");
  if (!mainEl) return;
  mainEl.innerHTML = forumChipsHtml() + '<div class="item-rows" id="forumRows">' + skeletonHtml(2) + "</div>";
  const typeParam = cs.forum === "all" ? "discussion,question,idea" : cs.forum;
  const rows = await api("/posts?feed=latest&type=" + encodeURIComponent(typeParam) + "&limit=20");
  cs.posts = rows;
  cs.more = false;
  const rowsEl = document.getElementById("forumRows");
  rowsEl.innerHTML = rows.length
    ? rows.map((p) => postCardHtml(p)).join("")
    : '<div class="empty">ยังไม่มีกระทู้ในหมวดนี้ ลองไปสร้างโพสต์ประเภท "หัวข้อถกเถียง" หรือ "คำถาม" ที่ฟีดดูสิ</div>';
}

async function renderMain() {
  const mainEl = document.getElementById("cMain");
  if (!mainEl) return;
  if (cs.section === "feed") await renderFeedMain();
  else if (cs.section === "discover") await renderDiscoverMain();
  else if (cs.section === "forum") await renderForumMain();
  else if (cs.section === "groups") {
    if (cs.openGroup) await renderGroupView(mainEl, cs.openGroup);
    else await renderGroupsMain();
  }
  else mainEl.innerHTML = placeholderHtml(cs.section);
}

async function renderSide() {
  const sideEl = document.getElementById("cSide");
  if (!sideEl) return;
  const layout = document.querySelector(".community-layout");
  if (cs.section === "discover") {
    sideEl.innerHTML = "";
    if (layout) layout.classList.add("no-side");
    return;
  }
  if (layout) layout.classList.remove("no-side");
  let data = null;
  try { data = await api("/community/overview"); } catch (err) {}
  if (!data) { sideEl.innerHTML = ""; return; }
  sideEl.innerHTML =
    '<div class="panel"><div class="side-title">🔥 เทรนด์ตอนนี้</div><div class="side-rows">' +
    (data.trending.length
      ? data.trending.map((t) => {
        const ttitle = String(t.title || t.content || "").slice(0, 60);
        return '<button class="side-item" data-cact="jumpto" data-post="' + t.id + '">' +
          '<span class="si-main"><b>' + (POST_TYPE_EMOJI[t.type] || "📝") + " " + esc(ttitle) + "</b>" +
          '<small class="muted">โดย ' + esc(t.display_name) + " · ❤ " + t.reactions_total + " · 💬 " + t.comments_total + "</small></span></button>";
      }).join("")
      : '<div class="empty" style="padding:18px">ยังไม่มีเรื่องเทรนด์</div>') +
    "</div></div>" +
    '<div class="panel"><div class="side-title">🌱 นักผจญภัยใหม่</div><div class="side-rows">' +
    (data.new_members.length
      ? data.new_members.map((u) =>
        '<div class="side-item">' + avatarHtml(u.display_name) +
        '<div class="si-main"><b>' + esc(u.display_name) + '</b><small class="muted">@' + esc(u.username) + " · LV " + u.level + "</small></div>" +
        (u.following_by_me ? '<span class="badge s-approved">ติดตามแล้ว</span>' : '<button class="btn btn-ghost btn-sm" data-cact="follow" data-user="' + u.id + '">ติดตาม</button>') +
        "</div>").join("")
      : '<div class="empty" style="padding:18px">ยังไม่มีสมาชิกใหม่</div>') +
    "</div></div>" +
    '<div class="panel"><div class="side-title">👥 กลุ่มยอดนิยม</div><div class="side-rows">' +
    (data.groups.length
      ? data.groups.map((g) =>
        '<button class="side-item" data-cact="gopen" data-group="' + g.id + '"><div class="si-main"><b>' + esc(g.name) +
        '</b><small class="muted">สมาชิก ' + g.members + " คน</small></div></button>").join("")
      : '<div class="empty" style="padding:18px">ยังไม่มีกลุ่ม</div>') +
    "</div></div>";
}

async function hydrateComments(pid) {
  const zone = document.querySelector('[data-postzone="' + pid + '"]');
  if (!zone) return;
  zone.hidden = false;
  zone.innerHTML = '<div class="skel-row"></div>';
  const data = await api("/posts/" + pid);
  const idx = cs.posts.findIndex((p) => p.id === pid);
  if (idx >= 0) cs.posts[idx] = data.post;
  zone.innerHTML = commentTreeHtml(data.comments, null, 0) + commentInputHtml(pid);
  const cbtn = document.querySelector('[data-cact="comment"][data-post="' + pid + '"]');
  if (cbtn) cbtn.innerHTML = "💬 " + data.post.comment_count;
}

async function refreshCard(pid) {
  const data = await api("/posts/" + pid);
  const idx = cs.posts.findIndex((p) => p.id === pid);
  if (idx >= 0) cs.posts[idx] = data.post;
  const card = document.querySelector('.post-card[data-post="' + pid + '"]');
  if (!card) return;
  const open = cs.openComments === pid;
  card.outerHTML = postCardHtml(data.post, open ? data.comments : null);
}

async function submitCreatePost() {
  const mainEl = document.getElementById("cMain");
  const d = cs.draft || freshDraft();
  const title = mainEl.querySelector("#cpTitle").value.trim();
  const content = mainEl.querySelector("#cpContent").value.trim();
  if (POST_TITLE_REQUIRED.includes(d.type) && title.length < 3) {
    toast("โพสต์ชนิดนี้ต้องมีหัวข้ออย่างน้อย 3 ตัวอักษร", true);
    return;
  }
  const pollEl = mainEl.querySelector("#cpPoll");
  const body = {
    type: d.type,
    title,
    content,
    category: mainEl.querySelector("#cpCategory").value,
    tags: mainEl.querySelector("#cpTags").value,
    media_url: mainEl.querySelector("#cpMedia").value.trim(),
    visibility: mainEl.querySelector("#cpVisibility").value,
    poll_options: pollEl ? pollEl.value : "",
  };
  if (cs.editing) {
    await api("/posts/" + cs.editing, { method: "PUT", body });
    toast("บันทึกการแก้ไขแล้ว");
  } else {
    await api("/posts", { method: "POST", body });
    toast("โพสต์แล้ว!");
  }
  cs.editing = null;
  cs.draft = freshDraft();
  await renderFeedMain();
}

async function communityClickHandler(e) {
  const btn = e.target.closest("[data-cact]");
  if (!btn) return;
  const act = btn.dataset.cact;
  try {
    if (act === "section") {
      collectDraft();
      cs.section = btn.dataset.section;
      cs.openComments = null;
      if (cs.section !== "groups") cs.openGroup = null;
      updateCommunityNav();
      await renderMain();
    } else if (act === "feed") {
      collectDraft();
      cs.feed = btn.dataset.feed;
      await renderFeedMain();
    } else if (act === "typeselect") {
      collectDraft();
      cs.draft.type = btn.dataset.type;
      const panel = document.getElementById("createPanel");
      if (panel) panel.outerHTML = createPanelHtml(cs.draft);
    } else if (act === "create") {
      await submitCreatePost();
    } else if (act === "canceledit") {
      cs.editing = null;
      cs.draft = freshDraft();
      const panel = document.getElementById("createPanel");
      if (panel) panel.outerHTML = createPanelHtml(cs.draft);
    } else if (act === "more") {
      cs.page += 1;
      await fetchFeed(true);
    } else if (act === "react") {
      await api("/posts/" + btn.dataset.post + "/react", { method: "POST", body: { type: btn.dataset.rtype } });
      await refreshCard(Number(btn.dataset.post));
    } else if (act === "vote") {
      await api("/posts/" + btn.dataset.post + "/vote", { method: "POST", body: { value: Number(btn.dataset.value) } });
      await refreshCard(Number(btn.dataset.post));
    } else if (act === "bookmark") {
      await api("/posts/" + btn.dataset.post + "/bookmark", { method: "POST" });
      await refreshCard(Number(btn.dataset.post));
    } else if (act === "pollopt") {
      await api("/posts/" + btn.dataset.post + "/poll", { method: "POST", body: { option: Number(btn.dataset.option) } });
      await refreshCard(Number(btn.dataset.post));
    } else if (act === "comment") {
      const pid = Number(btn.dataset.post);
      const zone = document.querySelector('[data-postzone="' + pid + '"]');
      if (!zone) return;
      if (!zone.hidden) {
        zone.hidden = true;
        cs.openComments = null;
      } else {
        cs.openComments = pid;
        await hydrateComments(pid);
      }
    } else if (act === "reply") {
      const box = document.getElementById("rb-" + btn.dataset.comment);
      if (box) {
        box.hidden = !box.hidden;
        const input = document.getElementById("ri-" + btn.dataset.comment);
        if (input && !box.hidden) input.focus();
      }
    } else if (act === "send" || act === "sendreply") {
      const pid = Number(btn.dataset.post);
      const cid = act === "sendreply" ? Number(btn.dataset.comment) : null;
      const input = document.getElementById((cid ? "ri-" : "ci-") + (cid || pid));
      const text = input ? input.value.trim() : "";
      if (!text) return;
      await api("/posts/" + pid + "/comments", { method: "POST", body: { content: text, parent_id: cid } });
      cs.openComments = pid;
      await hydrateComments(pid);
      toast(cid ? "ตอบกลับแล้ว" : "คอมเมนต์แล้ว");
    } else if (act === "share") {
      const p = cs.posts.find((x) => x.id === Number(btn.dataset.post));
      if (!p) return;
      const text = (p.title ? p.title + "\n\n" : "") + p.content;
      try {
        await navigator.clipboard.writeText(text);
        toast("คัดลอกเนื้อหาโพสต์แล้ว");
      } catch (err) {
        toast("คัดลอกไม่สำเร็จ ลองคัดลอกเองนะ", true);
      }
    } else if (act === "follow") {
      const r = await api("/users/" + btn.dataset.user + "/follow", { method: "POST" });
      toast(r.following ? "ติดตามแล้ว" : "เลิกติดตามแล้ว");
      if (btn.dataset.post) await refreshCard(Number(btn.dataset.post));
      else if (btn.closest("#cSide")) await renderSide();
      else if (r.following) {
        const badge = document.createElement("span");
        badge.className = "badge s-approved";
        badge.textContent = "กำลังติดตาม";
        btn.replaceWith(badge);
      } else {
        btn.textContent = "+ ติดตาม";
      }
    } else if (act === "unfollow") {
      const r = await api("/users/" + btn.dataset.user + "/follow", { method: "POST" });
      const row = btn.closest(".side-item");
      if (row) row.remove();
      toast(r.following ? "ติดตามแล้ว" : "เลิกติดตามแล้ว");
    } else if (act === "forumfilter") {
      cs.forum = btn.dataset.filter;
      await renderMain();
    } else if (act === "jumpto") {
      const pid = Number(btn.dataset.post);
      if (cs.section !== "feed") {
        cs.section = "feed";
        updateCommunityNav();
        await renderMain();
      }
      const card = document.querySelector('.post-card[data-post="' + pid + '"]');
      if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
      else toast("โพสต์อยู่หน้าถัดไป ลองกดโหลดเพิ่มนะ");
    } else if (act === "edit") {
      const p = cs.posts.find((x) => x.id === Number(btn.dataset.post));
      if (!p) return;
      cs.editing = p.id;
      cs.draft = {
        type: p.type, title: p.title, content: p.content, category: p.category,
        tags: p.tags.join(", "), media_url: p.media_url,
        poll_options: p.poll_options.join("\n"), visibility: p.visibility,
      };
      await renderFeedMain();
      document.getElementById("cMain").scrollIntoView({ behavior: "smooth" });
    } else if (act === "del") {
      if (!confirm("ลบโพสต์นี้ไหม ลบแล้วกู้คืนไม่ได้นะ")) return;
      await api("/posts/" + btn.dataset.post, { method: "DELETE" });
      cs.posts = cs.posts.filter((x) => x.id !== Number(btn.dataset.post));
      const card = document.querySelector('.post-card[data-post="' + btn.dataset.post + '"]');
      if (card) card.remove();
      toast("ลบโพสต์แล้ว");
    } else if (act === "search") {
      await doMemberSearch();
    } else if (act === "accept") {
      await api("/friends/" + btn.dataset.user + "/accept", { method: "POST" });
      toast("ตอบรับเป็นเพื่อนแล้ว!");
      await renderMain();
    } else if (act === "gfilter") {
      cs.groupDomain = btn.dataset.domain || null;
      cs.openGroup = null;
      await renderMain();
    } else if (act === "gopen") {
      cs.section = "groups";
      cs.openGroup = Number(btn.dataset.group);
      updateCommunityNav();
      await renderMain();
      await renderSide();
    } else if (act === "gback") {
      cs.openGroup = null;
      await renderMain();
    } else if (act === "creategroup") {
      const mainEl = document.getElementById("cMain");
      const name = mainEl.querySelector("#groupName").value.trim();
      const domain = mainEl.querySelector("#groupDomain").value;
      const visibility = mainEl.querySelector("#groupVisibility").value;
      const description = mainEl.querySelector("#groupDesc").value.trim();
      await api("/groups", {
        method: "POST",
        body: { name, domain, description, visibility },
      });
      toast("สร้างกลุ่มแล้ว!");
      cs.openGroup = null;
      await renderMain();
      await renderSide();
    } else if (act === "gjoin") {
      const r = await api("/groups/" + btn.dataset.group + "/join", { method: "POST" });
      toast(r.joined ? "เข้าร่วมกลุ่มแล้ว (สมาชิก " + r.members + " คน)" : "ออกจากกลุ่มแล้ว (สมาชิก " + r.members + " คน)");
      await renderMain();
      await renderSide();
    } else if (act === "gpost") {
      const mainEl = document.getElementById("cMain");
      const groupId = btn.dataset.group;
      const title = mainEl.querySelector("#groupPostTitle").value.trim();
      const content = mainEl.querySelector("#groupPostContent").value.trim();
      if (!content) {
        toast("กรุณาเขียนเนื้อหาโพสต์ก่อนนะ", true);
        return;
      }
      await api("/groups/" + groupId + "/posts", {
        method: "POST",
        body: { title, content, type: "general" },
      });
      toast("โพสต์ในกลุ่มแล้ว!");
      await renderMain();
    }
  } catch (err) {
    toast(err.message, true);
  }
}

ROUTES.community = async (el) => {
  document.title = "ชุมชน — LEVEL UP";
  if (!el.dataset.communityBound) {
    el.addEventListener("click", communityClickHandler);
    el.dataset.communityBound = "1";
  }
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">ชุมชนนักผจญภัย</h1>' +
    '<p class="page-sub">โพสต์ ถกเถียง ถาม-ตอบ กลุ่ม และกิจกรรมร่วมกัน — โลกสังคมของนักผจญภัย</p></div></div>' +
    '<div class="community-layout">' +
    '<aside class="c-nav" id="cNav">' + communityNavHtml() + "</aside>" +
    '<section class="c-main" id="cMain"></section>' +
    '<aside class="c-side" id="cSide"></aside>' +
    "</div>";
  await Promise.all([renderMain(), renderSide()]);
};

ROUTES.messages = async (el) => {
  document.title = "ข้อความ — LEVEL UP";
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">ข้อความ</h1>' +
    '<p class="page-sub">แชทส่วนตัวและแชทกลุ่มของนักผจญภัย</p></div></div>' +
    '<div class="panel" style="max-width:560px;margin:0 auto"><div class="ph-box">' +
    '<div class="ph-icon">💬</div>' +
    '<h3 class="ph-title">ระบบข้อความจะเปิดในเฟส 4</h3>' +
    '<p class="ph-desc">จะมีแชทส่วนตัว แชทกลุ่ม สถานะอ่าน/ไม่อ่าน และการแจ้งเตือนข้อความใหม่แบบเรียลไทม์ ไอคอนข้อความบนแถบด้านบนจะมีจุดแจ้งเตือนเมื่อมีข้อความใหม่ถึงคุณ</p>' +
    '<div class="ai-note">ตอนนี้ชวนเพื่อน ๆ คุยกันในฟีดชุมชนก่อนได้เลย</div>' +
    '<a class="btn btn-primary" href="#/community" style="margin-top:14px">ไปที่ฟีดชุมชน</a>' +
    "</div></div>";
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
    '<p class="page-sub">ซื้อขายความรู้ดิจิทัล ราคาไฮบริดโดย AI · ยอดของคุณ: ◈ ' + fmtN(me.user.xen) + " " + CURRENCY + "</p></div>" +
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
        '<b class="xen-price">' + fmtN(p.price) + ' ' + CURRENCY + '</b><span class="hint">เริ่มต้นสัญญาใช้ส่วนตัว</span></div></a>'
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
      '<span class="lo-main"><b>' + name + " · " + fmtN(price) + ' ' + CURRENCY + '</b><small>' + desc + " (x" + mult + ')</small></span></button>';
  };
  el.innerHTML =
    '<div class="page-head"><div><a class="small" href="#/market" class="backlink">← กลับมาร์เก็ตเพลส</a>' +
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
    '<div class="kv"><span>ราคาพื้นฐาน</span><b class="xen-price">' + fmtN(p.price) + " " + CURRENCY + "</b></div></div>" +
    '<div class="panel"><div class="panel-title">เลือกสัญญาอนุญาตแล้วซื้อ</div>' +
    (isMine
      ? '<div class="ai-note">นี่คือสินค้าของคุณเอง ติดตามยอดขายได้ที่<a href="#/creator" class="backlink"> แดชบอร์ดผู้สร้าง</a></div>'
      : '<div class="license-options" id="licenseList">' +
        LICENSE_INFO.map((l) => licenseRow(l[0], l[1], l[2], l[3])).join("") +
        '</div><div class="ai-note" style="margin-top:14px">ยอดของคุณ: <b>◈ ' + fmtN(me.user.xen) + " " + CURRENCY + "</b> · ซื้อแล้วรีวิวได้ทันที" +
        (me.user.verified ? "" : ' · <b>ต้องยืนยันตัวตนก่อนซื้อ</b> (<a href="#/settings">ไปยืนยัน →</a>)') + '</div>' +
        '<button class="btn btn-primary btn-lg" style="width:100%;margin-top:16px" id="buyBtn">ยืนยันการซื้อ (' + fmtN(p.price) + " " + CURRENCY + ")</button>") +
    (data.my_purchases.length
      ? '<hr class="divider"><b class="small">สัญญาที่คุณซื้อแล้ว:</b><div class="chip-row" style="margin-top:10px;margin-bottom:0">' +
        data.my_purchases.map((x) => '<span class="chip active" style="cursor:default">' + (LICENSE_INFO.find((l) => l[0] === x.license_type) || ["", x.license_type])[1] + " · " + fmtN(x.price_paid) + " " + CURRENCY + "</span>").join("") + "</div>"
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
      el.querySelector("#buyBtn").textContent = "ยืนยันการซื้อ (" + fmtN(Math.round(p.price * info[2])) + " " + CURRENCY + ")";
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
        toast("ซื้อสำเร็จ! ใช้ " + fmtN(r.price_paid) + " " + CURRENCY + " ไปรีวิวได้เลย");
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
    '<div class="stat-mini"><span>รายได้รวม (XEN)</span><b>◈ ' + fmtN(revenue) + "</b></div>" +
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
        '<div class="item-sub">' + PRODUCT_TYPE_LABEL[p.type] + " · " + fmtN(p.price) + " " + CURRENCY + " · ขายแล้ว " + p.sold + " ชิ้น · รายได้ " + fmtN(p.revenue) + " " + CURRENCY + "</div></div>" +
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
        '<b class="xen-price">' + fmtN(r.price) + " " + CURRENCY + "</b>" +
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
  document.title = "กระเป๋า " + CURRENCY + " — LEVEL UP";
  await refreshMe();
  const [w, purchases] = await Promise.all([api("/wallet"), api("/purchases")]);
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">กระเป๋า ' + CURRENCY + '</h1>' +
    '<p class="page-sub">สกุลเงินภายในเดียวของระบบ: ' + CURRENCY + " — แยกจาก EXP สมบูรณ์ (เควสไม่เคยให้ " + CURRENCY + ")</p></div></div>" +
    (w.verified
      ? ""
      : '<div class="ai-note warn verify-banner">🔒 <b>ยังไม่ได้ยืนยันตัวตน:</b> การโอน ' + CURRENCY + ' ให้เพื่อน (P2P) และการซื้อขายในมาร์เก็ตเพลส ต้องผ่านการยืนยันตัวตนก่อน <a href="#/settings">ไปยืนยันตัวตน →</a></div>') +
    '<div class="grid-2"><div class="panel" style="text-align:center">' +
    '<div class="muted small">ยอด ' + CURRENCY + " ของคุณ</div>" +
    '<div class="xen-big">◈ ' + xenHtml(w.balance) + "</div>" +
    '<hr class="divider"><div class="grid-2">' +
    '<div><b class="small">รางวัลกิจกรรมรายเดือน</b>' +
    '<p class="hint" style="margin:6px 0">เควสผ่านเดือนนี้ ' + w.monthly.approved_this_month + "/" + w.monthly.required + " อัน</p>" +
    (w.monthly.claimed ? '<span class="badge s-approved">รับเดือนนี้แล้ว</span>'
      : w.monthly.eligible ? '<button class="btn btn-primary btn-sm" id="claimMonthly">รับรางวัลรายเดือน</button>'
      : '<span class="badge s-inprogress">ยังไม่ผ่านเงื่อนไข</span>') + "</div>" +
    '<div><b class="small">รางวัลครบรอบ 1 ปี</b>' +
    '<p class="hint" style="margin:6px 0">เป็นสมาชิกแล้ว ' + w.anniversary.days_since_join + "/" + w.anniversary.required_days + " วัน</p>" +
    (w.anniversary.claimed ? '<span class="badge s-approved">รับแล้ว</span>'
      : w.anniversary.eligible ? '<button class="btn btn-primary btn-sm" id="claimAnniv">รับรางวัล 1,000 ' + CURRENCY + "</button>"
      : '<span class="badge s-inprogress">ยังไม่ครบกำหนด</span>') + "</div></div></div>" +
    '<div class="panel"><div class="panel-title">โอน ' + CURRENCY + ' ให้เพื่อน (P2P Transfer)</div>' +
    '<p class="hint" style="margin-bottom:12px">ระบบเปิด (Open Ecosystem) — โอนได้เฉพาะบัญชีที่ผ่านการยืนยันตัวตนทั้งสองฝ่าย · ต่อครั้ง ' + fmtN(w.transfer.min) + "-" + fmtN(w.transfer.max_per_transfer) + " " + CURRENCY + " · ต่อวันสูงสุด " + fmtN(w.transfer.max_out_per_day) + " " + CURRENCY + " (วันนี้โอนไปแล้ว " + fmtN(w.transfer.sent_today) + ")</p>" +
    '<form id="transferForm">' +
    '<div class="field"><label>ชื่อผู้ใช้ผู้รับ</label><input type="text" id="toUsername" placeholder="เช่น nat" required></div>' +
    '<div class="grid-2"><div class="field"><label>จำนวน (' + CURRENCY + ')</label><input type="number" id="transferAmount" min="' + w.transfer.min + '" max="' + w.transfer.max_per_transfer + '" required></div>' +
    '<div class="field"><label>โน้ต (ไม่บังคับ)</label><input type="text" id="transferNote" maxlength="200" placeholder="ทักทายเพื่อนสักหน่อย"></div></div>' +
    '<button class="btn btn-primary" type="submit">โอน ' + CURRENCY + " ทันที</button></form>" +
    '<div id="transferResult" style="margin-top:12px"></div>' +
    '<hr class="divider"><div class="panel-title" style="font-size:.95rem">กติกาเศรษฐกิจ ' + CURRENCY + "</div>" +
    '<div class="kv"><span>ทำเควสได้อะไร</span><b>EXP เท่านั้น — ห้ามให้ ' + CURRENCY + " จากเควสเด็ดขาด</b></div>" +
    '<div class="kv"><span>' + CURRENCY + ' มาจากไหน</span><b>รางวัลรายเดือน · ครบรอบ 1 ปี · ขายของในมาร์เก็ตเพลส · แอดมินมอบ (บันทึกทุกครั้ง)</b></div>' +
    '<div class="kv"><span>โอน P2P</span><b>ได้ เมื่อยืนยันตัวตนทั้งสองฝ่าย + บันทึก ledger + audit</b></div>' +
    '<div class="kv"><span>บัญชีแยกประเภท</span><b>append-only + idempotency key กันธุรกรรมซ้ำ</b></div>' +
    "</div></div>" +
    '<div class="grid-2" style="margin-top:18px">' +
    '<div class="panel"><div class="panel-title">บัญชีแยกประเภท ' + CURRENCY + ' (Ledger)</div><div class="table-wrap"><table class="table">' +
    "<tr><th>วันที่</th><th>รายการ</th><th>จำนวน</th></tr>" +
    (w.ledger.length
      ? w.ledger.map((t) =>
        "<tr><td class='small'>" + fmtDT(t.created_at) + "</td><td>" + esc(XEN_SOURCE_LABEL[t.allowed_source] || t.allowed_source) +
        (t.note ? "<br><small class='muted'>" + esc(t.note) + "</small>" : "") + "</td><td class='" +
        (t.amount >= 0 ? "tx-plus" : "tx-minus") + "'>" + (t.amount >= 0 ? "+" : "") + fmtN(t.amount) + " " + CURRENCY + "</td></tr>"
      ).join("")
      : "<tr><td colspan='3'>ยังไม่มีธุรกรรม</td></tr>") +
    "</table></div></div>" +
    '<div class="panel"><div class="panel-title">สินค้าที่ซื้อแล้ว (' + purchases.length + ")</div><div class='item-rows'>" +
    (purchases.length
      ? purchases.map((x) =>
        '<a class="item-row" href="#/product/' + x.product_id + '" style="text-decoration:none;color:inherit">' +
        '<div class="item-main"><div class="item-title">' + esc(x.title) + "</div>" +
        '<div class="item-sub">' + (LICENSE_INFO.find((l) => l[0] === x.license_type) || ["", x.license_type])[1] + " · " + fmtDT(x.created_at) + "</div></div>" +
        '<div class="item-side"><span class="tx-minus">-' + fmtN(x.price_paid) + " " + CURRENCY + "</span></div></a>"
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
        toast("ได้รับ " + fmtN(r.amount) + " " + CURRENCY + "!");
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
        toast("Happy Anniversary! ได้รับ " + fmtN(r.amount) + " " + CURRENCY);
        ROUTES.wallet(el);
      } catch (err) { toast(err.message, true); }
    });
  }
  const tf = el.querySelector("#transferForm");
  if (tf) {
    tf.addEventListener("submit", async (e) => {
      e.preventDefault();
      const box = el.querySelector("#transferResult");
      try {
        const r = await api("/xen/transfer", {
          method: "POST",
          body: {
            to_username: el.querySelector("#toUsername").value.trim(),
            amount: Number(el.querySelector("#transferAmount").value),
            note: el.querySelector("#transferNote").value.trim(),
          },
        });
        await refreshMe();
        updateNav();
        box.innerHTML = '<div class="ai-note ok"><b>โอนสำเร็จ:</b> ' + fmtN(r.amount) + " " + CURRENCY + " ให้ @" + esc(r.to) + " · เหลือ " + fmtN(r.balance) + " " + CURRENCY + "</div>";
        toast("โอน " + fmtN(r.amount) + " " + CURRENCY + " ให้ @" + r.to + " แล้ว");
        setTimeout(() => ROUTES.wallet(el), 900);
      } catch (err) {
        box.innerHTML = '<div class="ai-note warn">' + esc(err.message) + "</div>";
      }
    });
  }
};

ROUTES.achievements = async (el) => {
  document.title = "รางวัลและความสำเร็จ — LEVEL UP";
  await refreshMe();
  const data = await api("/rewards");
  const groups = [
    ["achievement", "🏆 ความสำเร็จ (Achievements)", "รางวัลจากการทำครบเงื่อนไข ให้ทั้ง EXP โบนัสและการันตีในโชว์เคส"],
    ["badge", "🎖️ เบดจ์ (Badges)", "ตราสัญลักษณ์ประจำตัวสำหรับจัดแสดงในโปรไฟล์"],
    ["title", "👑 ยศ (Titles)", "ยศที่สวมใส่ได้ แสดงถัดจากชื่อโปรไฟล์ — เลือกยศที่ใช้ได้จากด้านล่าง"],
  ];
  const section = (type, title, desc) => {
    const items = data.rewards.filter((r) => r.reward_type === type);
    const earnedCount = items.filter((r) => r.earned_at).length;
    return '<div class="panel"><div class="panel-title">' + title + ' <span class="muted small">(' + earnedCount + "/" + items.length + ' รายการ)</span></div>' +
      '<p class="hint" style="margin-bottom:14px">' + desc + "</p>" +
      '<div class="ach-grid">' +
      items.map((r) => {
        const icon = type === "badge" ? (r.icon_url || "🎖️") + " " : type === "title" ? "👑 " : "🏆 ";
        const titleCtl = type === "title" && r.earned_at
          ? (data.active_title_id === r.id
            ? '<div class="ach-when active">★ กำลังใช้ยศนี้</div>'
            : '<button class="btn btn-ghost btn-sm" style="margin-top:8px" data-settitle="' + r.id + '">ใช้ยศนี้</button>')
          : "";
        return '<div class="ach-card ' + (r.earned_at ? "earned" : "locked") + '"><b>' + (r.earned_at ? "" : "🔒 ") + icon + esc(r.name) + "</b>" +
          "<small>" + esc(r.description) + "</small>" +
          (r.exp_bonus ? '<small class="muted">+' + r.exp_bonus + " EXP เมื่อปลดล็อก</small>" : "") +
          (r.earned_at ? '<div class="ach-when">ได้รับเมื่อ ' + fmtDT(r.earned_at) + "</div>" : '<div class="ach-when">ยังไม่ปลดล็อก</div>') +
          titleCtl + "</div>";
      }).join("") + "</div></div>";
  };
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">รางวัลและความสำเร็จ</h1>' +
    '<p class="page-sub">โชว์เคสรางวัล 3 ประเภท: ความสำเร็จ · เบดจ์ · ยศ — ทุกรางวัลให้ EXP โบนัสเท่านั้น ไม่มี XEN</p></div></div>' +
    '<div class="ai-note" style="margin-bottom:18px"><b>แนวทางระบบรางวัล (Option A):</b> รางวัลมีไว้จัดแสดงความสำเร็จ (EXP / Badge / Title / Achievement) — ไม่มีระบบรีเซ็ตแต้มสกิลหรือร้านไอเทมตกแต่ง</div>' +
    groups.map((g) => section(g[0], g[1], g[2])).join("");
  el.querySelectorAll("[data-settitle]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await api("/me/title", { method: "POST", body: { reward_id: Number(btn.dataset.settitle) } });
        await refreshMe();
        updateNav();
        toast("ตั้งยศใหม่แล้ว 👑");
        ROUTES.achievements(el);
      } catch (err) { toast(err.message, true); }
    });
  });
};

ROUTES.settings = async (el) => {
  document.title = "ตั้งค่า — LEVEL UP";
  await refreshMe();
  const u = me.user;
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">ตั้งค่า</h1><p class="page-sub">ข้อมูลส่วนตัว ความปลอดภัย และการยืนยันตัวตน</p></div></div>' +
    '<div class="grid-2"><div class="panel"><div class="panel-title">โปรไฟล์ (สาธารณะ)</div>' +
    '<form id="profileForm">' +
    '<div class="field"><label>ชื่อที่แสดง</label><input type="text" id="displayName" value="' + esc(u.display_name) + '"></div>' +
    '<div class="field"><label>ลิงก์รูปโปรไฟล์ (ไม่บังคับ · https://...)</label><input type="text" id="avatarUrl" value="' + esc(u.avatar_url || "") + '" placeholder="https://example.com/avatar.png"></div>' +
    '<div class="field"><label>แนะนำตัว (Bio)</label><textarea id="bio" maxlength="300">' + esc(u.bio) + "</textarea></div>" +
    '<div class="kv"><span>ชื่อผู้ใช้</span><b>@' + esc(u.username) + "</b></div>" +
    '<div class="kv"><span>วันเกิด (ข้อมูลส่วนตัว — เก็บเพื่อคัดกรองเควสตามช่วงวัยเท่านั้น ไม่เปิดเผยสาธารณะ)</span><b>' + (u.age !== null && u.age !== undefined ? "ตั้งค่าแล้ว (อายุในเกม " + u.age + " ปี)" : "ยังไม่ได้ตั้ง (ตั้งตอนเริ่มใช้งาน)") + "</b></div>" +
    '<button class="btn btn-primary" style="margin-top:14px">บันทึกโปรไฟล์</button></form></div>' +
    '<div><div class="panel"><div class="panel-title">ยืนยันตัวตน (Identity Verification)</div>' +
    '<p class="hint" style="margin-bottom:12px">ข้อมูลการยืนยันตัวตนถูกเก็บแยกในตารางส่วนตัว <b>user_identities</b> — ไม่เปิดเผยต่อสาธารณะ จะแสดงเพียง "ตรวจสอบแล้ว ✓" บนโปรไฟล์</p>' +
    '<div class="kv"><span>สถานะ</span>' + verifiedChip(u.verified) + "</div>" +
    (u.verified
      ? '<div class="ai-note ok">บัญชีของคุณผ่านการยืนยันตัวตนแล้ว — โอน XEN (P2P) และซื้อขายในมาร์เก็ตเพลสได้ตามปกติ</div>'
      : '<form id="verifyForm" style="margin-top:12px">' +
        '<div class="field"><label>รหัสอ้างอิงตัวตน (เช่น เลขบัตรประชาชนหรือรหัสนักเรียน 4-60 ตัว)</label><input type="text" id="identityRef" maxlength="60" placeholder="1-2345-67890-12-1" required></div>' +
        '<button class="btn btn-primary">ยืนยันตัวตน (ระบบจำลอง KYC)</button></form>' +
        '<p class="hint" style="margin-top:10px">ยังไม่ยืนยันตัวตน = โอน XEN และซื้อขายในมาร์เก็ตเพลสไม่ได้</p>') +
    "</div>" +
    '<div class="panel"><div class="panel-title">เปลี่ยนรหัสผ่าน</div>' +
    '<form id="pwForm">' +
    '<div class="field"><label>รหัสผ่านเดิม</label><input type="password" id="oldPw" required></div>' +
    '<div class="field"><label>รหัสผ่านใหม่ (อย่างน้อย 4 ตัว)</label><input type="password" id="newPw" required></div>' +
    '<button class="btn btn-primary">เปลี่ยนรหัสผ่าน</button></form></div>' +
    '<div class="panel"><div class="panel-title">โลกของฉัน</div>' +
    '<p class="hint" style="margin-bottom:12px">เปลี่ยนธีมสีของทั้งเว็บได้ที่หน้า My World</p>' +
    '<a class="btn btn-ghost" href="#/world">ไปหน้า My World</a></div>' +
    '<div class="panel"><div class="panel-title">เซสชัน</div>' +
    '<p class="hint" style="margin-bottom:12px">ออกจากระบบในอุปกรณ์นี้ (ข้อมูลทั้งหมดยังอยู่ในบัญชี)</p>' +
    '<button class="btn btn-ghost" id="logoutBtn2">ออกจากระบบ</button></div></div></div>';
  el.querySelector("#profileForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await api("/me", {
        method: "PUT",
        body: {
          display_name: el.querySelector("#displayName").value.trim(),
          bio: el.querySelector("#bio").value,
          avatar_url: el.querySelector("#avatarUrl").value.trim(),
        },
      });
      await refreshMe();
      updateNav();
      toast("บันทึกโปรไฟล์แล้ว");
    } catch (err) { toast(err.message, true); }
  });
  const vf = el.querySelector("#verifyForm");
  if (vf) {
    vf.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api("/me/identity/verify", {
          method: "POST",
          body: { identity_ref: el.querySelector("#identityRef").value.trim() },
        });
        await refreshMe();
        updateNav();
        toast("ยืนยันตัวตนสำเร็จ! ได้ยศและเบดจ์ verified ✅");
        ROUTES.settings(el);
      } catch (err) { toast(err.message, true); }
    });
  }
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
    adminGenPreview = null;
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
  const tabs = [["attempts", "รอตรวจเควส"], ["users", "ผู้ใช้"], ["products", "สินค้า"], ["audit", "Audit Logs"]];
  let body = "";
  if (adminTab === "attempts") {
    const list = await api("/admin/attempts");
    body = '<div class="item-rows">' +
      (list.length
        ? list.map((a) =>
          '<div class="post-card"><div class="post-head">' + avatarHtml(a.display_name) +
          "<div><b>" + esc(a.display_name) + '</b> <small class="muted">@' + esc(a.username) + "</small><br>" +
          "<small>" + esc(a.quest_title) + " (+" + a.exp_reward + " EXP · " + DIFF_LABEL[a.difficulty] + " · " + verifyLabel(a.verification) + ") · " + fmtDT(a.submitted_at) + "</small></div></div>" +
          '<div class="evidence-box">' + esc(a.evidence) + "</div>" +
          '<div class="inline-actions" style="margin-top:12px">' +
          '<button class="btn btn-primary btn-sm" data-a="' + a.id + '">อนุมัติ</button>' +
          '<button class="btn btn-ghost btn-sm" data-r="' + a.id + '">ปฏิเสธ</button></div></div>'
        ).join("")
        : '<div class="empty">ไม่มีรายการรอตรวจ 🎉</div>') + "</div>";
  } else if (adminTab === "users") {
    const users = await api("/admin/users");
    body = '<div class="table-wrap"><table class="table"><tr><th>ผู้ใช้</th><th>สถานะ</th><th>LV</th><th>EXP</th><th>' + CURRENCY + '</th><th>ยืนยันตัวตน</th><th>มอบ ' + CURRENCY + "</th><th>สิทธิ์</th></tr>" +
      users.map((u) =>
        "<tr><td><b>" + esc(u.display_name) + "</b> <small class='muted'>@" + esc(u.username) + "</small><br><small class='muted'>เข้าร่วม " + fmtDT(u.created_at) + "</small></td>" +
        "<td>" + (u.role === "admin" ? '<span class="badge b-ai">แอดมิน</span>' : '<span class="badge b-self">ผู้ใช้</span>') + "</td>" +
        "<td>" + u.level + "</td><td>" + fmtN(u.exp) + "</td><td>◈ " + fmtN(u.xen) + "</td>" +
        "<td>" + (u.verified ? '<span class="badge s-approved">✓ ยืนยันแล้ว</span>' : '<span class="badge s-inprogress">ยังไม่ยืนยัน</span>') + "</td>" +
        '<td><div class="inline-actions"><input type="number" placeholder="จำนวน" style="width:90px" data-gamount="' + u.id + '">' +
        '<button class="btn btn-primary btn-sm" data-grant="' + u.id + '">มอบ</button></div></td>' +
        '<td><button class="btn btn-ghost btn-sm" data-role="' + u.id + '" data-val="' + (u.role === "admin" ? "user" : "admin") + '">' +
        (u.role === "admin" ? "ปลดสิทธิ์แอดมิน" : "ตั้งเป็นแอดมิน") + "</button></td></tr>"
      ).join("") + "</table></div>";
  } else if (adminTab === "audit") {
    const logs = await api("/admin/audit-logs?limit=100");
    body = '<p class="hint" style="margin-bottom:12px">ทุกการอนุมัติเควส การมอบ/โอน XEN การเปลี่ยนสิทธิ์ และการยืนยันตัวตน ถูกบันทึกไว้ที่นี่ (append-only)</p>' +
      '<div class="table-wrap"><table class="table"><tr><th>เวลา</th><th>ผู้กระทำ</th><th>การกระทำ</th><th>เป้าหมาย</th><th>รายละเอียด</th></tr>' +
      (logs.length
        ? logs.map((l) =>
          "<tr><td class='small'>" + fmtDT(l.created_at) + "</td>" +
          "<td><b>" + esc(l.actor_name || "ระบบ") + "</b>" + (l.actor_username ? " <small class='muted'>@" + esc(l.actor_username) + "</small>" : "") + "</td>" +
          "<td><span class='badge b-dom'>" + esc(l.action) + "</span></td>" +
          "<td class='small'>" + esc(l.target_type) + " #" + esc(l.target_id) + "</td>" +
          "<td class='small muted'>" + esc(JSON.stringify(l.metadata)) + "</td></tr>"
        ).join("")
        : "<tr><td colspan='5'>ยังไม่มีบันทึก</td></tr>") +
      "</table></div>";
  } else {
    const products = await api("/admin/products");
    body = '<div class="table-wrap"><table class="table"><tr><th>สินค้า</th><th>ผู้ขาย</th><th>ราคา</th><th>ขายแล้ว</th><th>สถานะ</th><th></th></tr>' +
      products.map((p) =>
        "<tr><td><b>" + esc(p.title) + "</b><br><small class='muted'>" + PRODUCT_TYPE_LABEL[p.type] + "</small></td>" +
        "<td>" + esc(p.seller_name) + "</td><td>◈ " + fmtN(p.price) + "</td><td>" + p.sold + "</td>" +
        "<td>" + (p.status === "active" ? '<span class="badge s-approved">ขายอยู่</span>' : '<span class="badge s-rejected">ถูกถอด</span>') + "</td>" +
        '<td>' + (p.status === "active" ? '<button class="btn btn-ghost btn-sm" data-remove="' + p.id + '">ถอดออก</button>' : "") + "</td></tr>"
      ).join("") + "</table></div>";
  }
  const statCards = [
    ["ผู้ใช้", stats.users], ["เควส", stats.quests], ["รอตรวจ", stats.attempts_pending],
    ["เควสผ่านแล้ว", stats.attempts_approved], ["สินค้า", stats.products], ["การซื้อขาย", stats.purchases],
    ["โพสต์", stats.posts], ["XEN รวมในระบบ", "◈ " + fmtN(stats.xen_total)], ["Audit Logs", fmtN(stats.audit_logs)],
  ];
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">ห้องแอดมิน</h1>' +
    '<p class="page-sub">ภาพรวมระบบ การตรวจสอบ และการมอบ ' + CURRENCY + " (ทุกการมอบ " + CURRENCY + " ถูกบันทึกใน ledger + audit log)</p></div></div>" +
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
        await api("/quest-submissions/" + id + "/decision", { method: "POST", body: { approve, note: "ตรวจสอบโดยแอดมิน" } });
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
      if (!amount) { toast("กรอกจำนวน " + CURRENCY + " ก่อน", true); return; }
      try {
        const r = await api("/admin/users/" + id + "/grant", { method: "POST", body: { amount, reason: "รางวัลพิเศษ" } });
        toast("มอบ " + fmtN(amount) + " " + CURRENCY + " แล้ว (ยอดใหม่ " + fmtN(r.balance) + ")");
        ROUTES.admin(el);
      } catch (err) { toast(err.message, true); }
    });
  });
  el.querySelectorAll("[data-role]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await api("/admin/users/" + btn.dataset.role + "/role", { method: "POST", body: { role: btn.dataset.val } });
        toast("เปลี่ยนสิทธิ์แล้ว (บันทึกใน audit log)");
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
